import { createDefaultPaintSchema, PaintSchemaMap, PaintStatus } from "./constants";

export function formatPrice(price: number, lang: "tr" | "en" = "tr"): string {
  const formatted = new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US").format(price);
  return `${formatted} TL`;
}

export function formatNumber(value: number, lang: "tr" | "en" = "tr"): string {
  return new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US").format(value);
}

export function formatDate(date: string | Date, lang: "tr" | "en" = "tr"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: string | Date, lang: "tr" | "en" = "tr"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-US", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeTime(date: string | Date, lang: "tr" | "en" = "tr"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return lang === "tr" ? "Az önce" : "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === "tr" ? `${diffMin} dk önce` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === "tr" ? `${diffHr} sa önce` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return lang === "tr" ? `${diffDay} gün önce` : `${diffDay}d ago`;
  return formatDate(d, lang);
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function normalizeImages(images: unknown): string[] {
  if (Array.isArray(images)) {
    return images.filter((i): i is string => typeof i === "string" && i.length > 0);
  }
  if (typeof images === "string") {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed)) {
        return parsed.filter((i): i is string => typeof i === "string" && i.length > 0);
      }
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizePaintSchema(schema: unknown): PaintSchemaMap {
  const defaults = createDefaultPaintSchema();
  let parsed: Record<string, unknown> = {};
  if (schema && typeof schema === "object" && !Array.isArray(schema)) {
    parsed = schema as Record<string, unknown>;
  } else if (typeof schema === "string") {
    try {
      const json = JSON.parse(schema);
      if (json && typeof json === "object") parsed = json;
    } catch {
      // ignore
    }
  }
  const validStatuses = new Set(["original", "local_painted", "painted", "replaced"]);
  const result: PaintSchemaMap = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const val = parsed[key];
    if (typeof val === "string" && validStatuses.has(val)) {
      result[key] = val as PaintStatus;
    }
  }
  return result;
}

export function cleanPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("90")) return digits;
  if (digits.startsWith("0")) return "90" + digits.slice(1);
  return "90" + digits;
}
