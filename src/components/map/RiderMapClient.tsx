"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Navigation,
  Plus,
  Minus,
  Eye,
  EyeOff,
  Bike,
  User as UserIcon,
  Crosshair,
  CheckCircle2,
  X,
  Layers,
  Search,
  ExternalLink,
  Radio,
  LocateFixed,
} from "lucide-react";
import type { RiderLocationItem } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { CITY_COORDINATES, RIDING_STATUSES } from "@/lib/constants";
import { formatRelativeTime, haversineDistanceKm } from "@/lib/utils";
import { EmergencyButton } from "@/components/social/EmergencyButton";

const TILE_SIZE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 18;

type MapStyle = "roadmap" | "satellite" | "dark";

function latLngToWorld(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clamped = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const y = (0.5 - Math.log((1 + clamped) / (1 - clamped)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldToLatLng(x: number, y: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

const STATUS_PIN_COLOR: Record<string, string> = {
  riding: "#10b981",
  available: "#f97316",
  break: "#f59e0b",
  garage: "#64748b",
  emergency: "#dc2626",
};

const STATUS_PILL: Record<string, string> = {
  riding: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  available: "bg-brand-500/15 text-brand-600 dark:text-brand-400",
  break: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
  garage: "bg-slate-500/15 text-slate-500 dark:text-slate-400",
  emergency: "bg-red-600 text-white animate-pulse",
};

export function RiderMapClient() {
  const { user, refreshAuth } = useAuth();
  const { t, lang } = useI18n();

  const [riders, setRiders] = useState<RiderLocationItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Map viewport (default centered on Turkey, zooms to exact street level up to z=18)
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: 39.2,
    lng: 30.8,
  });
  const [zoom, setZoom] = useState(6);
  const [mapStyle, setMapStyle] = useState<MapStyle>("roadmap");
  const [size, setSize] = useState({ w: 800, h: 600 });
  const mapRef = useRef<HTMLDivElement | null>(null);

  // Search box (search riders OR real street/district via Nominatim)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchingPlace, setSearchingPlace] = useState(false);

  // Live GPS tracking state
  const [liveGpsPos, setLiveGpsPos] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [liveTracking, setLiveTracking] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const lastSyncRef = useRef<number>(0);

  // Drag state
  const draggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; wx: number; wy: number }>({
    x: 0,
    y: 0,
    wx: 0,
    wy: 0,
  });
  const draggedDistRef = useRef(0);

  // My live location controls
  const [pickMode, setPickMode] = useState(false);
  const [myStatus, setMyStatus] = useState<string>("available");
  const [myLocationLabel, setMyLocationLabel] = useState<string>("");
  const [myVisible, setMyVisible] = useState<boolean>(true);
  const [updatingLoc, setUpdatingLoc] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState("");

  useEffect(() => {
    if (user) {
      setMyStatus(user.ridingStatus || "available");
      setMyLocationLabel(user.locationLabel || user.city || "");
      setMyVisible(user.isLocationVisible ?? true);
    }
  }, [user]);

  const loadRiders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/riders/locations", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRiders(data.riders || []);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRiders(false);
    // Live refresh every 15 seconds + immediate refresh on SOS toggle
    const interval = window.setInterval(() => loadRiders(true), 15000);
    const onEmergency = () => loadRiders(true);
    window.addEventListener("devir:emergency-changed", onEmergency);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("devir:emergency-changed", onEmergency);
    };
  }, [loadRiders]);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const updateSize = () => {
      setSize({ w: el.clientWidth || 800, h: el.clientHeight || 600 });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reverse geocode lat/lng -> real neighborhood/street name
  const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${lang}`
      );
      if (!res.ok) return null;
      const data = await res.json();
      const addr = data?.address;
      if (!addr) return null;
      const parts = [
        addr.road || addr.neighbourhood || addr.suburb,
        addr.town || addr.county || addr.city_district,
        addr.province || addr.city || addr.state,
      ].filter(Boolean);
      return parts.slice(0, 3).join(", ") || null;
    } catch {
      return null;
    }
  };

  const saveMyLocation = useCallback(
    async (payload: Record<string, unknown>, silent = false) => {
      if (!user) return;
      if (!silent) {
        setUpdatingLoc(true);
        setStatusFeedback("");
      }
      try {
        const res = await fetch("/api/riders/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ridingStatus: myStatus,
            locationLabel: myLocationLabel,
            isLocationVisible: myVisible,
            ...payload,
          }),
        });
        if (res.ok) {
          await refreshAuth();
          await loadRiders(true);
          if (!silent) {
            setStatusFeedback(t.map.gpsUpdated);
            setTimeout(() => setStatusFeedback(""), 3000);
          }
        }
      } finally {
        if (!silent) setUpdatingLoc(false);
      }
    },
    [user, myStatus, myLocationLabel, myVisible, refreshAuth, loadRiders, t.map.gpsUpdated]
  );

  // Helper: get device position with automatic fallback for Windows/desktop Wi-Fi location
  const getDevicePosition = (): Promise<GeolocationPosition> =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        (firstErr) => {
          // If permission explicitly denied, don't retry
          if (firstErr.code === firstErr.PERMISSION_DENIED) {
            reject(firstErr);
            return;
          }
          // Retry with lower accuracy (uses Wi-Fi/network location on PC/laptop)
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 60000,
          });
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
      );
    });

  // One-shot exact device GPS share (immediately moves user's pin & zooms to street level)
  const handleShareGps = async () => {
    if (!navigator.geolocation) {
      setStatusFeedback(t.map.gpsError);
      return;
    }
    setUpdatingLoc(true);
    setStatusFeedback("");
    try {
      const pos = await getDevicePosition();
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const accuracy = pos.coords.accuracy || 25;

      // Immediately move map & show blue dot at device's exact coordinates
      setLiveGpsPos({ lat, lng, accuracy });
      setCenter({ lat, lng });
      setZoom(16);
      setMyVisible(true);

      // Optimistically move/add user's own pin right away on the map
      if (user) {
        setRiders((prev) => {
          const exists = prev.some((r) => r.id === user.id);
          if (exists) {
            return prev.map((r) =>
              r.id === user.id
                ? {
                    ...r,
                    latitude: lat,
                    longitude: lng,
                    ridingStatus: myStatus,
                    lastLocationAt: new Date().toISOString(),
                  }
                : r
            );
          }
          return [
            {
              id: user.id,
              fullName: user.fullName,
              city: user.city,
              avatarUrl: user.avatarUrl,
              bio: user.bio,
              bikeInfo: user.bikeInfo,
              ridingStyle: user.ridingStyle,
              ridingStatus: myStatus,
              locationLabel: myLocationLabel || user.city,
              latitude: lat,
              longitude: lng,
              lastLocationAt: new Date().toISOString(),
              listingsCount: 0,
              followersCount: 0,
            },
            ...prev,
          ];
        });
        setSelectedId(user.id);
      }

      // Resolve exact street/neighborhood name
      const placeName = await reverseGeocode(lat, lng);
      const finalLabel = placeName || myLocationLabel || user?.city || "";
      if (placeName) setMyLocationLabel(placeName);

      if (user) {
        await saveMyLocation({
          latitude: lat,
          longitude: lng,
          locationLabel: finalLabel,
          isLocationVisible: true,
        });
      } else {
        setStatusFeedback(t.map.gpsUpdated);
        setUpdatingLoc(false);
      }
    } catch (err) {
      setUpdatingLoc(false);
      const geoErr = err as GeolocationPositionError;
      if (geoErr?.code === 1) {
        setStatusFeedback(
          lang === "tr"
            ? "Konum izni reddedildi. Tarayıcı adres çubuğundan konum iznine 'İzin Ver' deyin."
            : "Location permission denied. Please allow location access in your browser."
        );
      } else {
        setStatusFeedback(
          lang === "tr"
            ? "Cihaz konumu alınamadı. Windows Ayarlar > Gizlilik > Konum hizmetlerinin açık olduğundan emin olun."
            : t.map.gpsError
        );
      }
    }
  };

  // Continuous live GPS tracking (like Google Maps blue dot)
  const toggleLiveTracking = () => {
    if (liveTracking) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setLiveTracking(false);
      return;
    }
    if (!navigator.geolocation) {
      setStatusFeedback(t.map.gpsError);
      return;
    }
    setLiveTracking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLiveGpsPos({ lat, lng, accuracy: pos.coords.accuracy || 25 });
        const now = Date.now();
        if (now - lastSyncRef.current > 15000) {
          lastSyncRef.current = now;
          setCenter({ lat, lng });
          setZoom((z) => (z < 15 ? 16 : z));
          const placeName = await reverseGeocode(lat, lng);
          if (placeName) setMyLocationLabel(placeName);
          if (user) {
            await saveMyLocation(
              {
                latitude: lat,
                longitude: lng,
                locationLabel: placeName || myLocationLabel,
                ridingStatus: "riding",
                isLocationVisible: true,
              },
              true
            );
            setMyStatus("riding");
            setMyVisible(true);
          }
        }
      },
      () => {
        setStatusFeedback(t.map.gpsError);
        setLiveTracking(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const centerWorld = useMemo(
    () => latLngToWorld(center.lat, center.lng, zoom),
    [center.lat, center.lng, zoom]
  );

  // Smooth mouse-wheel zoom toward cursor (just like Google Maps)
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1 : -1;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
      if (nextZoom === zoom) return;

      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Keep the geographic point under the mouse cursor fixed while zooming
      const cw = latLngToWorld(center.lat, center.lng, zoom);
      const cursorWorldX = cw.x - rect.width / 2 + mouseX;
      const cursorWorldY = cw.y - rect.height / 2 + mouseY;
      const cursorGeo = worldToLatLng(cursorWorldX, cursorWorldY, zoom);

      const newCursorWorld = latLngToWorld(cursorGeo.lat, cursorGeo.lng, nextZoom);
      const newCenterWorldX = newCursorWorld.x + rect.width / 2 - mouseX;
      const newCenterWorldY = newCursorWorld.y + rect.height / 2 - mouseY;
      const newCenter = worldToLatLng(newCenterWorldX, newCenterWorldY, nextZoom);

      setZoom(nextZoom);
      setCenter({
        lat: Math.max(-80, Math.min(80, newCenter.lat)),
        lng: newCenter.lng,
      });
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [zoom, center]);

  // Visible XYZ map tiles (Google Maps Roadmap / Satellite Hybrid / Dark)
  const tiles = useMemo(() => {
    const maxTile = Math.pow(2, zoom);
    const left = centerWorld.x - size.w / 2;
    const top = centerWorld.y - size.h / 2;
    const minTx = Math.floor(left / TILE_SIZE);
    const maxTx = Math.floor((left + size.w) / TILE_SIZE);
    const minTy = Math.max(0, Math.floor(top / TILE_SIZE));
    const maxTy = Math.min(maxTile - 1, Math.floor((top + size.h) / TILE_SIZE));

    const hl = lang === "tr" ? "tr" : "en";
    const list: { key: string; x: number; y: number; url: string }[] = [];
    for (let tx = minTx; tx <= maxTx; tx++) {
      const wrappedTx = ((tx % maxTile) + maxTile) % maxTile;
      for (let ty = minTy; ty <= maxTy; ty++) {
        const px = tx * TILE_SIZE - left;
        const py = ty * TILE_SIZE - top;
        let url = "";
        if (mapStyle === "roadmap") {
          url = `https://mt1.google.com/vt/lyrs=m&hl=${hl}&x=${wrappedTx}&y=${ty}&z=${zoom}`;
        } else if (mapStyle === "satellite") {
          url = `https://mt1.google.com/vt/lyrs=y&hl=${hl}&x=${wrappedTx}&y=${ty}&z=${zoom}`;
        } else {
          url = `https://basemaps.cartocdn.com/dark_all/${zoom}/${wrappedTx}/${ty}@2x.png`;
        }
        list.push({ key: `${mapStyle}-${zoom}-${tx}-${ty}`, x: px, y: py, url });
      }
    }
    return list;
  }, [centerWorld, size, zoom, mapStyle, lang]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    draggedDistRef.current = 0;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      wx: centerWorld.x,
      wy: centerWorld.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    draggedDistRef.current = Math.hypot(dx, dy);
    const nextCenter = worldToLatLng(
      dragStartRef.current.wx - dx,
      dragStartRef.current.wy - dy,
      zoom
    );
    setCenter({
      lat: Math.max(-80, Math.min(80, nextCenter.lat)),
      lng: nextCenter.lng,
    });
  };

  const handlePointerUp = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;

    if (pickMode && user && draggedDistRef.current < 6 && mapRef.current) {
      const rect = mapRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const wx = centerWorld.x - size.w / 2 + clickX;
      const wy = centerWorld.y - size.h / 2 + clickY;
      const picked = worldToLatLng(wx, wy, zoom);
      setPickMode(false);
      const placeName = await reverseGeocode(picked.lat, picked.lng);
      if (placeName) setMyLocationLabel(placeName);
      await saveMyLocation({
        latitude: picked.lat,
        longitude: picked.lng,
        locationLabel: placeName || myLocationLabel,
        isLocationVisible: true,
      });
      setMyVisible(true);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pickMode || !mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const wx = centerWorld.x - size.w / 2 + clickX;
    const wy = centerWorld.y - size.h / 2 + clickY;
    const target = worldToLatLng(wx, wy, zoom);
    setCenter(target);
    setZoom((z) => Math.min(MAX_ZOOM, z + 2));
  };

  // Search place on map (Google Maps style search bar)
  const handlePlaceSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    // First check if it matches a rider name or bike
    const matchedRider = riders.find(
      (r) =>
        r.fullName.toLowerCase().includes(q.toLowerCase()) ||
        (r.bikeInfo || "").toLowerCase().includes(q.toLowerCase())
    );
    if (matchedRider) {
      focusRider(matchedRider);
      return;
    }

    // Otherwise geocode address/district/city in Turkey
    setSearchingPlace(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tr&q=${encodeURIComponent(
          q
        )}`
      );
      if (res.ok) {
        const items = await res.json();
        if (items?.[0]) {
          setCenter({ lat: Number(items[0].lat), lng: Number(items[0].lon) });
          setZoom(14);
        }
      }
    } finally {
      setSearchingPlace(false);
    }
  };

  const jumpToCity = (city: string) => {
    if (!city) {
      setCenter({ lat: 39.2, lng: 30.8 });
      setZoom(6);
      return;
    }
    const c = CITY_COORDINATES[city];
    if (c) {
      setCenter({ lat: c.lat, lng: c.lng });
      setZoom(12);
    }
  };

  const focusRider = (r: RiderLocationItem) => {
    setSelectedId(r.id);
    setCenter({ lat: r.latitude, lng: r.longitude });
    setZoom((z) => (z < 15 ? 15 : z));
  };

  const selectedRider = riders.find((r) => r.id === selectedId) || null;

  const refLat = liveGpsPos?.lat ?? user?.latitude ?? null;
  const refLng = liveGpsPos?.lng ?? user?.longitude ?? null;

  const sortedRiders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? riders.filter(
          (r) =>
            r.fullName.toLowerCase().includes(q) ||
            (r.bikeInfo || "").toLowerCase().includes(q) ||
            (r.locationLabel || "").toLowerCase().includes(q) ||
            r.city.toLowerCase().includes(q)
        )
      : riders;

    return [...filtered].sort((a, b) => {
      // Emergency riders always pinned to top
      if (a.ridingStatus === "emergency" && b.ridingStatus !== "emergency") return -1;
      if (b.ridingStatus === "emergency" && a.ridingStatus !== "emergency") return 1;
      if (refLat === null || refLng === null) return 0;
      const da = haversineDistanceKm(refLat, refLng, a.latitude, a.longitude);
      const db = haversineDistanceKm(refLat, refLng, b.latitude, b.longitude);
      return da - db;
    });
  }, [riders, searchQuery, refLat, refLng]);

  const getStatusLabel = (st?: string | null) => {
    const key = (st || "available") as keyof typeof t.social.statuses;
    return t.social.statuses[key] || t.social.statuses.available;
  };

  // Project live blue dot
  const blueDotPos = useMemo(() => {
    if (!liveGpsPos) return null;
    const w = latLngToWorld(liveGpsPos.lat, liveGpsPos.lng, zoom);
    return {
      x: w.x - (centerWorld.x - size.w / 2),
      y: w.y - (centerWorld.y - size.h / 2),
    };
  }, [liveGpsPos, zoom, centerWorld, size]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header & Controls */}
      <div className="rounded-3xl bg-gradient-to-br from-carbon-900 via-carbon-850 to-carbon-950 border border-carbon-800 p-5 sm:p-6 text-white shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {riders.length} {t.map.activeRiders}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">{t.map.title}</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">{t.map.subtitle}</p>
          </div>

          {user ? (
            <div className="flex flex-wrap items-center gap-2">
              <EmergencyButton onTriggered={() => loadRiders(true)} />
              <button
                type="button"
                disabled={updatingLoc}
                onClick={handleShareGps}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/25 transition-colors"
              >
                <Navigation className="w-4 h-4" />
                {updatingLoc ? t.map.updatingGps : t.map.shareGps}
              </button>
              <button
                type="button"
                onClick={toggleLiveTracking}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-colors ${
                  liveTracking
                    ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/30"
                    : "bg-white/10 border-white/15 text-white hover:bg-white/15"
                }`}
              >
                <Radio className={`w-4 h-4 ${liveTracking ? "animate-pulse" : ""}`} />
                {liveTracking
                  ? lang === "tr"
                    ? "Canlı Takip Açık"
                    : "Live Tracking On"
                  : lang === "tr"
                  ? "Canlı Takip"
                  : "Live Track"}
              </button>
              <button
                type="button"
                onClick={() => setPickMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-colors ${
                  pickMode
                    ? "bg-brand-500 border-brand-500 text-white"
                    : "bg-white/10 border-white/15 text-white hover:bg-white/15"
                }`}
              >
                <Crosshair className="w-4 h-4" />
                {lang === "tr" ? "Haritadan İşaretle" : "Pin on Map"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !myVisible;
                  setMyVisible(next);
                  saveMyLocation({ isLocationVisible: next });
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                  myVisible
                    ? "bg-white/10 border-emerald-500/40 text-emerald-300"
                    : "bg-red-500/15 border-red-500/40 text-red-300"
                }`}
              >
                {myVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                {myVisible ? t.map.visibilityOn : t.map.visibilityOff}
              </button>
            </div>
          ) : (
            <Link
              href="/login?redirect=/map"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold self-start"
            >
              <Navigation className="w-4 h-4" />
              {t.nav.login}
            </Link>
          )}
        </div>

        {/* User status bar */}
        {user && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-white/10">
            <div className="md:col-span-4">
              <select
                value={myStatus}
                onChange={(e) => setMyStatus(e.target.value)}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-bold text-white focus:border-brand-500 focus:outline-none"
              >
                {RIDING_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-carbon-900 text-white">
                    {t.social.statuses[st]}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <input
                type="text"
                value={myLocationLabel}
                onChange={(e) => setMyLocationLabel(e.target.value)}
                placeholder={t.map.locationLabelPlaceholder}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="button"
                disabled={updatingLoc}
                onClick={() => saveMyLocation({})}
                className="w-full py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold transition-colors"
              >
                {t.map.saveLocation}
              </button>
            </div>
          </div>
        )}

        {statusFeedback && (
          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {statusFeedback}
          </p>
        )}
      </div>

      {/* City Quick Jump Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => jumpToCity("")}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-800 hover:border-brand-500 transition-colors"
        >
          {t.map.allCities}
        </button>
        {["İstanbul", "Ankara", "İzmir", "Antalya", "Bursa", "Muğla", "Eskişehir"].map(
          (city) => (
            <button
              key={city}
              type="button"
              onClick={() => jumpToCity(city)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-800 hover:border-brand-500 transition-colors"
            >
              {city}
            </button>
          )
        )}
      </div>

      {/* Map + Rider Directory Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Google-Maps-Style Map Canvas */}
        <div className="lg:col-span-8 relative rounded-3xl overflow-hidden border border-slate-200 dark:border-carbon-800 bg-slate-200 dark:bg-carbon-950 shadow-2xl h-[600px] select-none">
          <div
            ref={mapRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={handleDoubleClick}
            onPointerLeave={() => {
              draggingRef.current = false;
            }}
            className={`relative w-full h-full overflow-hidden touch-none ${
              pickMode ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"
            }`}
          >
            {/* Map Tiles */}
            {tiles.map((tile) => (
              <img
                key={tile.key}
                src={tile.url}
                alt=""
                draggable={false}
                className="absolute pointer-events-none select-none"
                style={{
                  left: Math.round(tile.x),
                  top: Math.round(tile.y),
                  width: TILE_SIZE,
                  height: TILE_SIZE,
                }}
              />
            ))}

            {/* Google Maps-Style Live Blue Dot for User's Real-Time GPS */}
            {blueDotPos && (
              <div
                className="absolute z-10 pointer-events-none"
                style={{
                  left: `${blueDotPos.x}px`,
                  top: `${blueDotPos.y}px`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <span className="absolute -inset-4 rounded-full bg-blue-500/25 animate-ping" />
                <span className="relative block w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg" />
              </div>
            )}

            {/* Google Maps-Style Teardrop Rider Pins */}
            {riders.map((r) => {
              const world = latLngToWorld(r.latitude, r.longitude, zoom);
              const px = world.x - (centerWorld.x - size.w / 2);
              const py = world.y - (centerWorld.y - size.h / 2);
              if (px < -80 || px > size.w + 80 || py < -80 || py > size.h + 80) {
                return null;
              }
              const isSelected = selectedId === r.id;
              const isMe = user?.id === r.id;
              const pinColor =
                STATUS_PIN_COLOR[r.ridingStatus || "available"] || STATUS_PIN_COLOR.available;

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    focusRider(r);
                  }}
                  style={{
                    left: `${px}px`,
                    top: `${py}px`,
                    transform: "translate(-50%, -100%)",
                  }}
                  className={`absolute flex flex-col items-center group transition-transform ${
                    isSelected ? "scale-115 z-30" : "z-20 hover:scale-110 hover:z-30"
                  }`}
                >
                  {/* Floating Name + Bike Label */}
                  <div className="mb-1 px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-carbon-900/95 text-slate-900 dark:text-white text-[11px] font-extrabold whitespace-nowrap shadow-lg border border-slate-200 dark:border-carbon-700 flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: pinColor }}
                    />
                    <span>{r.fullName.split(" ")[0]}</span>
                    {isMe && (
                      <span className="text-[9px] font-black text-blue-600 dark:text-blue-400">
                        ({lang === "tr" ? "Sen" : "You"})
                      </span>
                    )}
                  </div>

                  {/* Teardrop Pin Body */}
                  <div className="relative flex items-center justify-center">
                    {(r.ridingStatus === "riding" || r.ridingStatus === "emergency") && (
                      <span
                        className={`absolute rounded-full animate-ping ${
                          r.ridingStatus === "emergency"
                            ? "-inset-3 opacity-75"
                            : "-inset-1.5 opacity-45"
                        }`}
                        style={{ backgroundColor: pinColor }}
                      />
                    )}
                    <div
                      className={`relative w-12 h-12 rounded-full p-1 shadow-2xl flex items-center justify-center ${
                        r.ridingStatus === "emergency" ? "ring-4 ring-red-500/70" : ""
                      }`}
                      style={{
                        backgroundColor: pinColor,
                        boxShadow:
                          r.ridingStatus === "emergency"
                            ? "0 0 28px rgba(220,38,38,0.85)"
                            : "0 8px 20px rgba(0,0,0,0.45)",
                      }}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-carbon-900 flex items-center justify-center border-2 border-white">
                        {r.avatarUrl ? (
                          <img
                            src={r.avatarUrl}
                            alt={r.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-black text-white">
                            {r.fullName
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Teardrop Pointer Tip (exact lat/lng point) */}
                  <div
                    className="w-0 h-0 -mt-1"
                    style={{
                      borderLeft: "8px solid transparent",
                      borderRight: "8px solid transparent",
                      borderTop: `12px solid ${pinColor}`,
                      filter: "drop-shadow(0 3px 3px rgba(0,0,0,0.4))",
                    }}
                  />
                  {/* Ground Shadow Dot */}
                  <div className="w-3 h-1 rounded-full bg-black/40 -mt-0.5" />
                </button>
              );
            })}
          </div>

          {/* Top-Left Google Maps-Style Search Box */}
          <form
            onSubmit={handlePlaceSearch}
            className="absolute top-3 left-3 z-30 w-[calc(100%-76px)] max-w-xs"
          >
            <div className="relative flex items-center bg-white/95 dark:bg-carbon-900/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 dark:border-carbon-700">
              <Search className="w-4 h-4 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === "tr"
                    ? "Sürücü, motor veya mahalle ara..."
                    : "Search rider, bike, or address..."
                }
                className="w-full bg-transparent px-2.5 py-2.5 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1.5 mr-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                disabled={searchingPlace}
                className="px-3 py-1.5 mr-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-[11px] font-bold"
              >
                {lang === "tr" ? "Git" : "Go"}
              </button>
            </div>
          </form>

          {/* Pick Mode Banner */}
          {pickMode && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-brand-500 text-white text-xs font-extrabold shadow-xl whitespace-nowrap">
              {t.map.pickOnMapHint}
            </div>
          )}

          {/* Right Controls: Zoom + My Location */}
          <div className="absolute top-3 right-3 z-30 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
              className="p-2.5 rounded-xl bg-white/95 dark:bg-carbon-900/95 hover:bg-brand-500 hover:text-white text-slate-800 dark:text-white shadow-lg border border-slate-200 dark:border-carbon-700 transition-colors"
              aria-label="Zoom in"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
              className="p-2.5 rounded-xl bg-white/95 dark:bg-carbon-900/95 hover:bg-brand-500 hover:text-white text-slate-800 dark:text-white shadow-lg border border-slate-200 dark:border-carbon-700 transition-colors"
              aria-label="Zoom out"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleShareGps}
              title={t.map.shareGps}
              className="mt-1 p-2.5 rounded-xl bg-white/95 dark:bg-carbon-900/95 hover:bg-blue-600 hover:text-white text-blue-600 dark:text-blue-400 shadow-lg border border-slate-200 dark:border-carbon-700 transition-colors"
              aria-label="My Location"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom-Left Map Layer Switcher (Google Maps Roadmap | Satellite | Dark) */}
          <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1 p-1 rounded-2xl bg-white/95 dark:bg-carbon-900/95 backdrop-blur-md shadow-xl border border-slate-200 dark:border-carbon-700">
            <Layers className="w-3.5 h-3.5 text-slate-400 ml-2 mr-0.5 hidden sm:block" />
            {(
              [
                ["roadmap", lang === "tr" ? "Harita" : "Map"],
                ["satellite", lang === "tr" ? "Uydu" : "Satellite"],
                ["dark", lang === "tr" ? "Gece" : "Dark"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMapStyle(key)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition-colors ${
                  mapStyle === key
                    ? "bg-brand-500 text-white shadow-sm"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Selected Rider Floating Card */}
          {selectedRider && (
            <div className="absolute bottom-16 sm:bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-30 rounded-2xl bg-white/95 dark:bg-carbon-900/95 backdrop-blur-xl border border-slate-200 dark:border-carbon-700 p-4 shadow-2xl space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedRider.avatarUrl ? (
                    <img
                      src={selectedRider.avatarUrl}
                      alt={selectedRider.fullName}
                      className="w-12 h-12 rounded-full object-cover border-2 border-brand-500"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center">
                      <UserIcon className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-black text-sm text-slate-900 dark:text-white truncate">
                      {selectedRider.fullName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                      {selectedRider.locationLabel || selectedRider.city}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span
                  className={`px-2.5 py-1 rounded-full ${
                    STATUS_PILL[selectedRider.ridingStatus || "available"]
                  }`}
                >
                  {getStatusLabel(selectedRider.ridingStatus)}
                </span>
                {selectedRider.bikeInfo && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-carbon-800 text-slate-700 dark:text-slate-200">
                    <Bike className="w-3.5 h-3.5 text-brand-500" />
                    {selectedRider.bikeInfo}
                  </span>
                )}
                {refLat !== null && refLng !== null && user?.id !== selectedRider.id && (
                  <span className="text-slate-500 dark:text-slate-300">
                    {haversineDistanceKm(
                      refLat,
                      refLng,
                      selectedRider.latitude,
                      selectedRider.longitude
                    )}{" "}
                    {t.map.distanceAway}
                  </span>
                )}
              </div>

              {selectedRider.bio && (
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {selectedRider.bio}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-carbon-800">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedRider.latitude},${selectedRider.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {lang === "tr" ? "Yol Tarifi" : "Directions"}
                </a>
                <Link
                  href={`/sellers/${selectedRider.id}`}
                  className="px-3.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold transition-colors"
                >
                  {t.map.viewProfile} →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Active Riders Side List */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 space-y-3 max-h-[600px] overflow-y-auto">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
              {t.map.activeRiders} ({sortedRiders.length})
            </h2>
            <span className="text-[10px] font-bold text-emerald-500">● LIVE</span>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-2xl bg-slate-100 dark:bg-carbon-800 animate-pulse"
                />
              ))}
            </div>
          ) : sortedRiders.length === 0 ? (
            <p className="text-xs text-slate-500 p-4 text-center">{t.map.noRiders}</p>
          ) : (
            <div className="space-y-2">
              {sortedRiders.map((r) => {
                const dist =
                  refLat !== null && refLng !== null && user?.id !== r.id
                    ? haversineDistanceKm(refLat, refLng, r.latitude, r.longitude)
                    : null;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => focusRider(r)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                      r.ridingStatus === "emergency"
                        ? "border-2 border-red-500 bg-red-500/10"
                        : selectedId === r.id
                        ? "border-brand-500 bg-brand-500/10"
                        : "border-slate-100 dark:border-carbon-800 hover:border-brand-500/40 bg-slate-50/70 dark:bg-carbon-850"
                    }`}
                  >
                    {r.avatarUrl ? (
                      <img
                        src={r.avatarUrl}
                        alt={r.fullName}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center shrink-0">
                        <UserIcon className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {r.fullName}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            STATUS_PILL[r.ridingStatus || "available"]
                          }`}
                        >
                          {getStatusLabel(r.ridingStatus)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {r.bikeInfo || r.ridingStyle || r.city}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                        <span className="truncate">{r.locationLabel || r.city}</span>
                        {dist !== null ? (
                          <span className="font-bold text-brand-500 shrink-0 ml-2">
                            {dist} km
                          </span>
                        ) : (
                          r.lastLocationAt && (
                            <span className="shrink-0 ml-2">
                              {formatRelativeTime(r.lastLocationAt, lang)}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
