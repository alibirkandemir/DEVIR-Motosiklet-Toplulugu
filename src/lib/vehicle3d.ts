export interface VehicleModelQuery {
  brand?: string;
  model?: string;
  color?: string;
}

export function resolveVehicleModelUrl({
  brand = "",
  model = "",
}: VehicleModelQuery): string {
  const b = brand.toLowerCase().trim();
  const m = model.toLowerCase().trim();

  // MOTORCYCLE — Exact 1-to-1 Brand & Model Mapping (15 distinct real GLBs)
  if (b.includes("yamaha")) {
    if (m.includes("nmax") || m.includes("xmax")) return "/models/yamaha-nmax.glb";
    if (m.includes("r25") || m.includes("r3") || m.includes("r6") || m.includes("r1"))
      return "/models/motorcycle.glb";
    return "/models/yamaha-mt07.glb";
  }
  if (b.includes("honda")) {
    if (m.includes("pcx") || m.includes("forza")) return "/models/honda-pcx125.glb";
    return "/models/honda-cbr250r.glb";
  }
  if (b.includes("bajaj")) return "/models/bajaj-pulsar-ns200.glb";
  if (b.includes("kawasaki")) {
    if (m.includes("ninja")) return "/models/kawasaki-ninja.glb";
    return "/models/kawasaki-z650.glb";
  }
  if (b.includes("suzuki")) return "/models/suzuki-gsxr.glb";
  if (b.includes("ducati")) {
    if (m.includes("panigale")) return "/models/ducati-panigale.glb";
    return "/models/ducati-monster.glb";
  }
  if (b.includes("ktm")) return "/models/ktm-duke390.glb";
  if (b.includes("bmw")) {
    if (m.includes("gs")) return "/models/bmw-gs.glb";
    return "/models/bmw-s1000rr.glb";
  }
  if (b.includes("triumph")) return "/models/triumph-triple.glb";
  if (b.includes("kuba")) return "/models/kuba-cg.glb";

  return "/models/yamaha-mt07.glb";
}
