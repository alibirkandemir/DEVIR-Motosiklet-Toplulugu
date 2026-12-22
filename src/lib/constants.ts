export type PaintStatus = "original" | "local_painted" | "painted" | "replaced";

export const PAINT_STATUS_ORDER: PaintStatus[] = [
  "original",
  "local_painted",
  "painted",
  "replaced",
];

export const MOTORCYCLE_PAINT_PARTS = [
  "front_fender",
  "fuel_tank",
  "left_fairing",
  "right_fairing",
  "tail",
  "front_rim",
  "rear_rim",
  "chassis",
  "exhaust",
] as const;

export type MotorcyclePaintPart = (typeof MOTORCYCLE_PAINT_PARTS)[number];
export type PaintSchemaMap = Record<string, PaintStatus>;

export function createDefaultPaintSchema(): PaintSchemaMap {
  const schema: PaintSchemaMap = {};
  for (const part of MOTORCYCLE_PAINT_PARTS) {
    schema[part] = "original";
  }
  return schema;
}

export function getPaintSummary(paintSchema: PaintSchemaMap) {
  const counts = {
    original: 0,
    local_painted: 0,
    painted: 0,
    replaced: 0,
  };
  for (const status of Object.values(paintSchema)) {
    if (status in counts) {
      counts[status as PaintStatus] += 1;
    }
  }
  const isPaintFree =
    counts.local_painted === 0 && counts.painted === 0 && counts.replaced === 0;
  const issueCount = counts.local_painted + counts.painted + counts.replaced;
  return { ...counts, isPaintFree, issueCount };
}

export const MOTORCYCLE_BRANDS: Record<string, string[]> = {
  Yamaha: ["MT-07", "R25", "NMAX 155", "MT-09", "Tracer 9"],
  Honda: ["CBR250R", "PCX 125", "CB650R", "Africa Twin", "Forza 250"],
  Bajaj: ["Pulsar NS200", "Dominar 400"],
  Kawasaki: ["Z650", "Ninja 650", "Z900"],
  Suzuki: ["GSX-R600", "V-Strom 650"],
  Ducati: ["Panigale V2", "Monster", "Multistrada"],
  KTM: ["Duke 390", "390 Adventure"],
  BMW: ["S1000RR", "R1250GS", "F900R"],
  Triumph: ["Street Triple", "Tiger 900"],
  Kuba: ["CG"],
};

export const RIDING_STYLES = [
  "Naked",
  "Supersport",
  "Touring",
  "Enduro / Adventure",
  "Scooter",
  "Cruiser / Chopper",
] as const;

export const RIDING_STATUSES = [
  "riding",
  "available",
  "break",
  "garage",
] as const;

export type RidingStatus = (typeof RIDING_STATUSES)[number];

export const TURKEY_CITIES: Record<string, string[]> = {
  "İstanbul": ["Kadıköy", "Beşiktaş", "Şişli", "Üsküdar", "Ataşehir", "Bakırköy", "Sarıyer", "Maltepe", "Kartal", "Beylikdüzü"],
  "Ankara": ["Çankaya", "Yenimahalle", "Keçiören", "Etimesgut", "Gölbaşı", "Mamak"],
  "İzmir": ["Karşıyaka", "Bornova", "Konak", "Buca", "Çiğli", "Urla", "Güzelbahçe"],
  "Bursa": ["Nilüfer", "Osmangazi", "Yıldırım", "Mudanya"],
  "Antalya": ["Muratpaşa", "Konyaaltı", "Kepez", "Alanya", "Manavgat"],
  "Adana": ["Çukurova", "Seyhan", "Yüreğir"],
  "Kocaeli": ["İzmit", "Gebze", "Başiskele", "Kartepe"],
  "Muğla": ["Bodrum", "Fethiye", "Marmaris", "Menteşe"],
  "Eskişehir": ["Odunpazarı", "Tepebaşı"],
  "Konya": ["Selçuklu", "Meram", "Karatay"],
  "Gaziantep": ["Şehitkamil", "Şahinbey"],
  "Samsun": ["Atakum", "İlkadım"],
  "Kayseri": ["Melikgazi", "Kocasinan"],
  "Trabzon": ["Ortahisar", "Akçaabat"],
  "Mersin": ["Yenişehir", "Mezitli", "Toroslar"],
};

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  "İstanbul": { lat: 41.0082, lng: 28.9784 },
  "Ankara": { lat: 39.9334, lng: 32.8597 },
  "İzmir": { lat: 38.4237, lng: 27.1428 },
  "Bursa": { lat: 40.1885, lng: 29.061 },
  "Antalya": { lat: 36.8969, lng: 30.7133 },
  "Adana": { lat: 37.0, lng: 35.3213 },
  "Kocaeli": { lat: 40.7654, lng: 29.9408 },
  "Muğla": { lat: 37.2153, lng: 28.3636 },
  "Eskişehir": { lat: 39.7767, lng: 30.5206 },
  "Konya": { lat: 37.8746, lng: 32.4932 },
  "Gaziantep": { lat: 37.0662, lng: 37.3833 },
  "Samsun": { lat: 41.2867, lng: 36.33 },
  "Kayseri": { lat: 38.7312, lng: 35.4787 },
  "Trabzon": { lat: 41.0027, lng: 39.7168 },
  "Mersin": { lat: 36.8121, lng: 34.6415 },
};

export const FUEL_TYPES = ["gasoline", "electric", "hybrid"] as const;
export const TRANSMISSIONS = ["manual", "automatic", "semi_automatic"] as const;
export const COLORS = [
  "white",
  "black",
  "gray",
  "silver",
  "red",
  "blue",
  "navy",
  "green",
  "orange",
  "yellow",
] as const;

export const REPORT_REASONS = [
  "fake_listing",
  "wrong_price",
  "misleading_paint",
  "commercial_dealer",
  "sold_already",
  "other",
] as const;
