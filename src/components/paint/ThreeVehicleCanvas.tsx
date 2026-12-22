"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RotateCw, Eye, Loader2 } from "lucide-react";
import type { PaintSchemaMap, PaintStatus } from "@/lib/constants";
import { resolveVehicleModelUrl } from "@/lib/vehicle3d";

interface ThreeVehicleCanvasProps {
  brand?: string;
  model?: string;
  color?: string;
  value: PaintSchemaMap;
  activePart: string | null;
  hoveredPart: string | null;
  focusedPartLabel?: string | null;
  focusedStatusLabel?: string | null;
  lang: "tr" | "en";
  onPartHover: (part: string | null) => void;
  onPartClick: (part: string) => void;
}

const STATUS_HEX: Record<PaintStatus, number> = {
  original: 0x10b981,
  local_painted: 0xeab308,
  painted: 0xf97316,
  replaced: 0xef4444,
};

const STATUS_CSS: Record<PaintStatus, string> = {
  original: "#10b981",
  local_painted: "#eab308",
  painted: "#f97316",
  replaced: "#ef4444",
};

interface ZoneDef {
  key: string;
  pos: [number, number, number];
  size: [number, number, number];
  camDir: [number, number, number];
}

const MOTO_ZONES: ZoneDef[] = [
  { key: "front_fender", pos: [0, 0.44, 0.72], size: [0.34, 0.16, 0.28], camDir: [0.75, 0.42, 0.85] },
  { key: "fuel_tank", pos: [0, 0.74, 0.14], size: [0.5, 0.24, 0.36], camDir: [0.85, 0.72, 0.3] },
  { key: "left_fairing", pos: [0.46, 0.54, 0.32], size: [0.22, 0.34, 0.46], camDir: [1.0, 0.42, 0.35] },
  { key: "right_fairing", pos: [-0.46, 0.54, 0.32], size: [0.22, 0.34, 0.46], camDir: [-1.0, 0.42, 0.35] },
  { key: "tail", pos: [0, 0.72, -0.68], size: [0.4, 0.2, 0.44], camDir: [0.78, 0.55, -0.85] },
  { key: "front_rim", pos: [0, 0.25, 0.68], size: [0.26, 0.34, 0.34], camDir: [0.95, 0.28, 0.6] },
  { key: "rear_rim", pos: [0, 0.25, -0.66], size: [0.3, 0.36, 0.36], camDir: [0.95, 0.28, -0.6] },
  { key: "chassis", pos: [0, 0.48, -0.1], size: [0.48, 0.24, 0.5], camDir: [1.0, 0.42, -0.1] },
  { key: "exhaust", pos: [-0.44, 0.32, -0.44], size: [0.24, 0.2, 0.5], camDir: [-1.0, 0.34, -0.5] },
];

interface ZoneVisual {
  pin: THREE.Mesh;
  ring: THREE.Mesh;
  aura: THREE.Mesh;
  wire: THREE.LineSegments;
  beam: THREE.Mesh;
  pinMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  auraMat: THREE.MeshPhysicalMaterial;
  wireMat: THREE.LineBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  worldPos: THREE.Vector3;
  camDir: THREE.Vector3;
}

export function ThreeVehicleCanvas({
  brand,
  model,
  color,
  value,
  activePart,
  hoveredPart,
  focusedPartLabel,
  focusedStatusLabel,
  lang,
  onPartHover,
  onPartClick,
}: ThreeVehicleCanvasProps) {
  const modelUrl = resolveVehicleModelUrl({ brand, model, color });
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const zonesRef = useRef<Record<string, ZoneVisual>>({});
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);

  const onHoverRef = useRef(onPartHover);
  const onClickRef = useRef(onPartClick);
  onHoverRef.current = onPartHover;
  onClickRef.current = onPartClick;

  const focusedKeyRef = useRef<string | null>(null);
  focusedKeyRef.current = hoveredPart || activePart;

  const [autoRotate, setAutoRotate] = useState(true);
  const [modelLoading, setModelLoading] = useState(true);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setModelLoading(true);
    let disposed = false;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(2.8, 1.45, 2.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost, false);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 10, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf97316, 0.9);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const floorRadius = 1.95;
    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(floorRadius, floorRadius * 1.05, 0.08, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0b101b,
        metalness: 0.72,
        roughness: 0.24,
      })
    );
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(floorRadius * 0.94, floorRadius * 0.965, 64),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.004;
    scene.add(ringMesh);

    const vehicleRoot = new THREE.Group();
    scene.add(vehicleRoot);

    const zoneGroup = new THREE.Group();
    scene.add(zoneGroup);

    const modelMeshes: THREE.Object3D[] = [];
    const pinMeshes: THREE.Object3D[] = [];

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");

    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const loadTimer = window.setTimeout(() => {
      if (disposed) return;
      gltfLoader.load(
        modelUrl,
        (gltf) => {
          if (disposed) {
            gltf.scene.traverse((obj) => {
              if (obj instanceof THREE.Mesh) {
                obj.geometry?.dispose();
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (const m of mats) {
                  if (!m) continue;
                  for (const val of Object.values(m)) {
                    if (val instanceof THREE.Texture) val.dispose();
                  }
                  m.dispose();
                }
              }
            });
            return;
          }

          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          if (size.x > size.z * 1.15) {
            root.rotation.y += Math.PI / 2;
            root.updateMatrixWorld(true);
            box.setFromObject(root);
            box.getSize(size);
            box.getCenter(center);
          }

          const topThreshold = box.min.y + size.y * 0.88;
          let topZSum = 0;
          let topCount = 0;
          const v = new THREE.Vector3();
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj.geometry?.attributes?.position) {
              const posAttr = obj.geometry.attributes.position;
              const step = Math.max(1, Math.floor(posAttr.count / 1500));
              for (let i = 0; i < posAttr.count; i += step) {
                v.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
                if (v.y >= topThreshold) {
                  topZSum += v.z;
                  topCount += 1;
                }
              }
            }
          });
          if (topCount > 0 && topZSum / topCount < center.z) {
            root.rotation.y += Math.PI;
            root.updateMatrixWorld(true);
            box.setFromObject(root);
            box.getSize(size);
            box.getCenter(center);
          }

          const targetLen = 2.35;
          const maxHorizontal = Math.max(size.x, size.z) || 1;
          const scale = targetLen / maxHorizontal;

          root.scale.setScalar(scale);
          root.position.set(
            -center.x * scale,
            -box.min.y * scale,
            -center.z * scale
          );

          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              modelMeshes.push(obj);
            }
          });

          vehicleRoot.add(root);

          const finalBox = new THREE.Box3().setFromObject(vehicleRoot);
          const fSize = new THREE.Vector3();
          const fCenter = new THREE.Vector3();
          finalBox.getSize(fSize);
          finalBox.getCenter(fCenter);

          const builtZones: Record<string, ZoneVisual> = {};

          for (const z of MOTO_ZONES) {
            const wx = fCenter.x + z.pos[0] * (fSize.x / 2);
            const wy = finalBox.min.y + z.pos[1] * fSize.y;
            const wz = fCenter.z + z.pos[2] * (fSize.z / 2);

            const st = (value[z.key] || "original") as PaintStatus;
            const hex = STATUS_HEX[st];

            const pinRadius = 0.06;
            const pinMat = new THREE.MeshStandardMaterial({
              color: hex,
              emissive: hex,
              emissiveIntensity: st === "original" ? 0.8 : 2.0,
              roughness: 0.2,
              metalness: 0.3,
            });
            const pin = new THREE.Mesh(
              new THREE.SphereGeometry(pinRadius, 20, 20),
              pinMat
            );
            pin.position.set(wx, wy, wz);
            pin.userData.partKey = z.key;
            zoneGroup.add(pin);
            pinMeshes.push(pin);

            const ringMat = new THREE.MeshBasicMaterial({
              color: hex,
              transparent: true,
              opacity: st === "original" ? 0.35 : 0.9,
              side: THREE.DoubleSide,
            });
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(pinRadius * 1.4, pinRadius * 2.1, 28),
              ringMat
            );
            ring.position.set(wx, wy, wz);
            zoneGroup.add(ring);

            const auraGeo = new THREE.BoxGeometry(
              z.size[0] * fSize.x,
              z.size[1] * fSize.y,
              z.size[2] * fSize.z
            );
            const auraMat = new THREE.MeshPhysicalMaterial({
              color: hex,
              emissive: hex,
              emissiveIntensity: 1.0,
              transparent: true,
              opacity: st === "original" ? 0.0 : 0.32,
              roughness: 0.15,
              metalness: 0.1,
              depthWrite: false,
            });
            const aura = new THREE.Mesh(auraGeo, auraMat);
            aura.position.set(wx, wy, wz);
            aura.userData.partKey = z.key;
            zoneGroup.add(aura);

            const edgesGeo = new THREE.EdgesGeometry(auraGeo);
            const wireMat = new THREE.LineBasicMaterial({
              color: hex,
              transparent: true,
              opacity: st === "original" ? 0.0 : 0.85,
            });
            const wire = new THREE.LineSegments(edgesGeo, wireMat);
            wire.position.set(wx, wy, wz);
            zoneGroup.add(wire);

            const beamH = 0.45;
            const beamMat = new THREE.MeshBasicMaterial({
              color: hex,
              transparent: true,
              opacity: 0.0,
            });
            const beam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.014, 0.014, beamH, 10),
              beamMat
            );
            beam.position.set(wx, wy + beamH / 2, wz);
            zoneGroup.add(beam);

            builtZones[z.key] = {
              pin,
              ring,
              aura,
              wire,
              beam,
              pinMat,
              ringMat,
              auraMat,
              wireMat,
              beamMat,
              worldPos: new THREE.Vector3(wx, wy, wz),
              camDir: new THREE.Vector3(...z.camDir).normalize(),
            };
          }

          zonesRef.current = builtZones;
          setModelLoading(false);
        },
        undefined,
        (err) => {
          console.error("[ThreeVehicleCanvas] GLB load error:", err);
          setModelLoading(false);
        }
      );
    }, 60);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.7;
    controls.maxDistance = 5.8;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 0.68, 0);
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 0.9;
    controls.update();
    controlsRef.current = controls;

    controls.addEventListener("start", () => {
      targetCamPosRef.current = null;
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const pickPart = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const pinHits = raycaster.intersectObjects(pinMeshes, false);
      if (pinHits.length > 0 && pinHits[0].object.userData?.partKey) {
        return pinHits[0].object.userData.partKey as string;
      }

      const bodyHits = raycaster.intersectObjects(modelMeshes, false);
      if (bodyHits.length > 0) {
        const hitPt = bodyHits[0].point;
        let nearestKey: string | null = null;
        let minDist = Infinity;
        for (const [k, zv] of Object.entries(zonesRef.current)) {
          const d = hitPt.distanceTo(zv.worldPos);
          if (d < minDist) {
            minDist = d;
            nearestKey = k;
          }
        }
        return nearestKey;
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const found = pickPart(e.clientX, e.clientY);
      renderer.domElement.style.cursor = found ? "pointer" : "grab";
      onHoverRef.current(found);
    };

    const handlePointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 6) {
        const found = pickPart(e.clientX, e.clientY);
        if (found) onClickRef.current(found);
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (targetCamPosRef.current) {
        camera.position.lerp(targetCamPosRef.current, 0.08);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.05) {
          targetCamPosRef.current = null;
        }
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();

      const pulse = 1 + Math.sin(t * 4.5) * 0.18;
      const focusedKey = focusedKeyRef.current;

      for (const [k, zv] of Object.entries(zonesRef.current)) {
        zv.ring.lookAt(camera.position);
        const isFocused = focusedKey === k;
        zv.ring.scale.setScalar(isFocused ? pulse * 1.45 : pulse);
        if (isFocused) {
          zv.aura.scale.setScalar(1 + Math.sin(t * 4.5) * 0.035);
          zv.wire.scale.setScalar(1 + Math.sin(t * 4.5) * 0.035);
        } else {
          zv.aura.scale.setScalar(1);
          zv.wire.scale.setScalar(1);
        }
      }

      const labelEl = labelRef.current;
      if (labelEl) {
        const zv = focusedKey ? zonesRef.current[focusedKey] : null;
        if (zv) {
          projVec.set(zv.worldPos.x, zv.worldPos.y + 0.48, zv.worldPos.z);
          projVec.project(camera);
          const w = renderer.domElement.clientWidth;
          const h = renderer.domElement.clientHeight;
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          const clampedX = Math.max(90, Math.min(w - 90, sx));
          const clampedY = Math.max(44, Math.min(h - 70, sy));
          labelEl.style.opacity = projVec.z < 1 ? "1" : "0";
          labelEl.style.transform = `translate(-50%, -100%) translate(${clampedX}px, ${clampedY}px)`;
        } else {
          labelEl.style.opacity = "0";
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.clearTimeout(loadTimer);
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (!m) continue;
            for (const val of Object.values(m)) {
              if (val instanceof THREE.Texture) val.dispose();
            }
            m.dispose();
          }
        }
      });
      zonesRef.current = {};
      dracoLoader.dispose();
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelUrl]);

  useEffect(() => {
    if (!activePart) return;
    const zv = zonesRef.current[activePart];
    if (!zv) return;
    setAutoRotate(false);
    const dist = 3.2;
    const targetY = 0.68;
    targetCamPosRef.current = new THREE.Vector3(
      zv.camDir.x * dist,
      Math.max(0.85, targetY + zv.camDir.y * dist * 0.55),
      zv.camDir.z * dist
    );
  }, [activePart]);

  useEffect(() => {
    const anyFocused = Boolean(hoveredPart || activePart);

    for (const [key, zv] of Object.entries(zonesRef.current)) {
      const st = (value[key] || "original") as PaintStatus;
      const hex = STATUS_HEX[st];
      const isFocused = hoveredPart === key || activePart === key;
      const isDamaged = st !== "original";

      zv.pinMat.color.setHex(hex);
      zv.pinMat.emissive.setHex(hex);
      zv.pinMat.emissiveIntensity = isFocused ? 3.2 : isDamaged ? 1.8 : anyFocused ? 0.35 : 0.75;
      zv.pin.scale.setScalar(isFocused ? 1.65 : isDamaged ? 1.15 : anyFocused ? 0.65 : 0.85);

      zv.ringMat.color.setHex(hex);
      zv.ringMat.opacity = isFocused ? 1.0 : isDamaged ? 0.85 : anyFocused ? 0.15 : 0.35;

      zv.auraMat.color.setHex(hex);
      zv.auraMat.emissive.setHex(hex);
      zv.auraMat.emissiveIntensity = isFocused ? 1.45 : 0.75;
      zv.auraMat.opacity = isFocused ? 0.48 : isDamaged ? 0.28 : 0.0;

      zv.wireMat.color.setHex(isFocused ? 0xffffff : hex);
      zv.wireMat.opacity = isFocused ? 1.0 : isDamaged ? 0.85 : 0.0;

      zv.beamMat.color.setHex(hex);
      zv.beamMat.opacity = isFocused ? 0.95 : 0.0;
    }
  }, [value, hoveredPart, activePart, modelLoading]);

  const setPresetView = (preset: "iso" | "front" | "side" | "rear" | "top") => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    targetCamPosRef.current = null;
    setAutoRotate(false);
    const scale = 0.65;
    const positions: Record<typeof preset, [number, number, number]> = {
      iso: [4.3 * scale, 2.05 * scale, 4.4 * scale],
      front: [0, 1.25 * scale, 5.4 * scale],
      side: [5.4 * scale, 1.35 * scale, 0.01],
      rear: [0, 1.35 * scale, -5.4 * scale],
      top: [0.01, 6.2 * scale, 0.2],
    };
    cam.position.set(...positions[preset]);
    ctrl.update();
  };

  const focusedKey = hoveredPart || activePart;
  const focusedStatus = focusedKey
    ? ((value[focusedKey] || "original") as PaintStatus)
    : "original";

  return (
    <div className="relative w-full h-[420px] sm:h-[450px]">
      <div ref={mountRef} className="w-full h-full touch-none" />

      <div
        ref={labelRef}
        className="pointer-events-none absolute top-0 left-0 z-30 transition-opacity duration-150"
        style={{ opacity: 0 }}
      >
        {focusedKey && focusedPartLabel && (
          <div
            className="px-3.5 py-1.5 rounded-xl bg-black/90 backdrop-blur-md border-2 shadow-2xl whitespace-nowrap flex items-center gap-2"
            style={{
              borderColor: STATUS_CSS[focusedStatus],
              boxShadow: `0 0 22px ${STATUS_CSS[focusedStatus]}66`,
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: STATUS_CSS[focusedStatus] }}
            />
            <span className="text-xs font-black text-white">{focusedPartLabel}</span>
            {focusedStatusLabel && (
              <span
                className="text-[11px] font-extrabold px-2 py-0.5 rounded-md text-black"
                style={{ backgroundColor: STATUS_CSS[focusedStatus] }}
              >
                {focusedStatusLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {modelLoading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-carbon-950/70 backdrop-blur-sm text-xs font-bold text-slate-300">
          <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
          <span>{lang === "tr" ? "3D Model Yükleniyor..." : "Loading 3D Model..."}</span>
        </div>
      )}

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-black/70 backdrop-blur-md border border-white/10">
        {(
          [
            ["iso", "3D"],
            ["front", lang === "tr" ? "Ön" : "Front"],
            ["side", lang === "tr" ? "Yan" : "Side"],
            ["rear", lang === "tr" ? "Arka" : "Rear"],
            ["top", lang === "tr" ? "Üst" : "Top"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPresetView(key)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-200 hover:bg-brand-500 hover:text-white transition-colors"
          >
            {label}
          </button>
        ))}

        <span className="w-px h-4 bg-white/15 mx-0.5" />

        <button
          type="button"
          onClick={() => {
            targetCamPosRef.current = null;
            setAutoRotate((v) => !v);
          }}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
            autoRotate
              ? "bg-brand-500 text-white"
              : "text-slate-300 hover:bg-white/10"
          }`}
        >
          <RotateCw className={`w-3 h-3 ${autoRotate ? "animate-spin" : ""}`} />
          360°
        </button>
      </div>

      <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 border border-white/10 text-[10px] font-bold text-slate-300">
        <Eye className="w-3 h-3 text-brand-400" />
        {lang === "tr"
          ? "Sürükle: 360° Döndür • Parçaya Tıkla"
          : "Drag: 360° Orbit • Click Any Part"}
      </div>
    </div>
  );
}
