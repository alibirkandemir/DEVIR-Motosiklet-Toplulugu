"use client";

import React, { Component, useState } from "react";
import dynamic from "next/dynamic";
import { ShieldCheck, Box, Rotate3d } from "lucide-react";
import {
  MOTORCYCLE_PAINT_PARTS,
  PAINT_STATUS_ORDER,
  getPaintSummary,
  type PaintSchemaMap,
  type PaintStatus,
} from "@/lib/constants";
import { useI18n } from "@/contexts/I18nContext";

class ThreeErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const ThreeVehicleCanvas = dynamic(
  () => import("./ThreeVehicleCanvas").then((m) => m.ThreeVehicleCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[420px] flex items-center justify-center text-xs font-bold text-slate-400">
        3D Showroom...
      </div>
    ),
  }
);

interface PaintSchemaSVGProps {
  brand?: string;
  model?: string;
  color?: string;
  value: PaintSchemaMap;
  interactive?: boolean;
  onChange?: (next: PaintSchemaMap) => void;
}

const STATUS_COLORS: Record<
  PaintStatus,
  { light: string; mid: string; dark: string; stroke: string; glow: string }
> = {
  original: {
    light: "#34d399",
    mid: "#10b981",
    dark: "#065f46",
    stroke: "#6ee7b7",
    glow: "rgba(16, 185, 129, 0.55)",
  },
  local_painted: {
    light: "#fde047",
    mid: "#eab308",
    dark: "#854d0e",
    stroke: "#fef08a",
    glow: "rgba(234, 179, 8, 0.65)",
  },
  painted: {
    light: "#fb923c",
    mid: "#f97316",
    dark: "#9a3412",
    stroke: "#fed7aa",
    glow: "rgba(249, 115, 22, 0.7)",
  },
  replaced: {
    light: "#f87171",
    mid: "#ef4444",
    dark: "#991b1b",
    stroke: "#fecaca",
    glow: "rgba(239, 68, 68, 0.75)",
  },
};

const STATUS_BADGE: Record<PaintStatus, string> = {
  original: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  local_painted: "bg-amber-400/20 text-amber-700 dark:text-amber-300 border-amber-400/40",
  painted: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/40",
  replaced: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40",
};

export function PaintSchemaSVG({
  brand,
  model,
  color,
  value,
  interactive = false,
  onChange,
}: PaintSchemaSVGProps) {
  const { t, lang } = useI18n();
  const [activePart, setActivePart] = useState<string | null>(null);
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");

  const partsList = MOTORCYCLE_PAINT_PARTS;
  const summary = getPaintSummary(value);

  const cyclePart = (part: string) => {
    setActivePart(part);
    if (!interactive || !onChange) return;
    const current = value[part] || "original";
    const nextIdx = (PAINT_STATUS_ORDER.indexOf(current) + 1) % PAINT_STATUS_ORDER.length;
    onChange({ ...value, [part]: PAINT_STATUS_ORDER[nextIdx] });
  };

  const setPartStatus = (part: string, status: PaintStatus) => {
    if (!interactive || !onChange) return;
    onChange({ ...value, [part]: status });
  };

  const getPartLabel = (part: string) =>
    t.paint.parts[part as keyof typeof t.paint.parts] || part;

  const getStatusLabel = (status: PaintStatus) => t.paint.statuses[status] || status;

  const partProps2D = (part: string) => {
    const status = (value[part] || "original") as PaintStatus;
    const isHighlighted = hoveredPart === part || activePart === part;
    const palette = STATUS_COLORS[status];
    return {
      fill: palette.mid,
      fillOpacity: isHighlighted ? 0.95 : status === "original" ? 0.45 : 0.85,
      stroke: isHighlighted ? "#ffffff" : palette.stroke,
      strokeWidth: isHighlighted ? 2.5 : 1.2,
      className: "cursor-pointer transition-all duration-150",
      onMouseEnter: () => setHoveredPart(part),
      onMouseLeave: () => setHoveredPart(null),
      onClick: () => cyclePart(part),
    };
  };

  const focusedPart = hoveredPart || activePart;
  const focusedStatus = focusedPart
    ? ((value[focusedPart] || "original") as PaintStatus)
    : null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Box className="w-5 h-5 text-brand-500" />
            {t.paint.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {interactive ? t.paint.interactiveHint : t.paint.viewHint}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary.isPaintFree && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="w-4 h-4" />
              {t.paint.allOriginal}
            </span>
          )}
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-100 dark:bg-carbon-800 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold transition-colors ${
                viewMode === "3d"
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Rotate3d className="w-3.5 h-3.5" />
              3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-colors ${
                viewMode === "2d"
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              {lang === "tr" ? "2D Şema" : "2D Map"}
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
        {PAINT_STATUS_ORDER.map((st) => (
          <span
            key={st}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${STATUS_BADGE[st]}`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[st].mid }}
            />
            {getStatusLabel(st)} ({summary[st]})
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* 3D WebGL Stage or 2D Schematic */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#0b101b] via-[#101829] to-[#070a11] border border-slate-800 shadow-inner min-h-[420px] flex flex-col items-center justify-center">
          {/* Floating Active Part HUD */}
          {focusedPart && focusedStatus && (
            <div className="pointer-events-none absolute top-3 right-3 z-30">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 backdrop-blur-md border border-white/15 text-xs font-bold text-white shadow-lg">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[focusedStatus].light }}
                />
                <span>{getPartLabel(focusedPart)}:</span>
                <span style={{ color: STATUS_COLORS[focusedStatus].light }}>
                  {getStatusLabel(focusedStatus)}
                </span>
              </span>
            </div>
          )}

          {viewMode === "3d" ? (
            <ThreeErrorBoundary onError={() => setViewMode("2d")}>
              <ThreeVehicleCanvas
                brand={brand}
                model={model}
                color={color}
                value={value}
                activePart={activePart}
                hoveredPart={hoveredPart}
                focusedPartLabel={focusedPart ? getPartLabel(focusedPart) : null}
                focusedStatusLabel={focusedStatus ? getStatusLabel(focusedStatus) : null}
                lang={lang}
                onPartHover={setHoveredPart}
                onPartClick={cyclePart}
              />
            </ThreeErrorBoundary>
          ) : (
            <div className="p-4 w-full flex items-center justify-center">
              <svg
                viewBox="0 0 520 300"
                className="w-full max-w-[440px] h-auto select-none"
                role="img"
                aria-label={t.paint.title}
              >
                <circle cx="115" cy="215" r="56" fill="#0f172a" stroke="#334155" strokeWidth="14" />
                <circle cx="405" cy="215" r="56" fill="#0f172a" stroke="#334155" strokeWidth="14" />
                <circle cx="115" cy="215" r="38" {...partProps2D("rear_rim")} />
                <circle cx="405" cy="215" r="38" {...partProps2D("front_rim")} />
                <path d="M145 190 L225 140 L325 135 L305 205 L195 205 Z" {...partProps2D("chassis")} />
                <path d="M95 198 L240 212 L245 232 L98 222 Z" {...partProps2D("exhaust")} />
                <path d="M62 115 L182 130 L175 154 L76 144 Z" {...partProps2D("tail")} />
                <path d="M215 110 Q275 82 332 108 L322 142 L222 140 Z" {...partProps2D("fuel_tank")} />
                <path d="M322 112 L388 122 L374 160 L314 152 Z" {...partProps2D("left_fairing")} />
                <path d="M312 158 L374 166 L354 205 L292 198 Z" {...partProps2D("right_fairing")} />
                <path d="M362 154 Q405 138 446 164 L436 176 Q405 156 368 168 Z" {...partProps2D("front_fender")} />
              </svg>
            </div>
          )}
        </div>

        {/* Part-by-Part List & Interactive Controls */}
        <div className="lg:col-span-5 space-y-2 max-h-[430px] overflow-y-auto pr-1">
          {partsList.map((part) => {
            const st = (value[part] || "original") as PaintStatus;
            const isSelected = activePart === part || hoveredPart === part;
            return (
              <div
                key={part}
                onMouseEnter={() => setHoveredPart(part)}
                onMouseLeave={() => setHoveredPart(null)}
                onClick={() => setActivePart(part)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "border-brand-500 bg-brand-500/10 shadow-sm"
                    : "border-slate-100 dark:border-carbon-800 bg-slate-50 dark:bg-carbon-850"
                }`}
              >
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: STATUS_COLORS[st].mid }}
                  />
                  {getPartLabel(part)}
                </span>

                {interactive ? (
                  <select
                    value={st}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setPartStatus(part, e.target.value as PaintStatus)}
                    className="rounded-lg border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2 py-1 text-xs font-bold text-slate-800 dark:text-white focus:border-brand-500 focus:outline-none"
                  >
                    {PAINT_STATUS_ORDER.map((opt) => (
                      <option key={opt} value={opt}>
                        {getStatusLabel(opt)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_BADGE[st]}`}
                  >
                    {getStatusLabel(st)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
