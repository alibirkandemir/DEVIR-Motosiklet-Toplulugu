"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, CheckCircle2, Trash2 } from "lucide-react";
import { useCompare } from "@/contexts/CompareContext";
import { useI18n } from "@/contexts/I18nContext";
import type { ListingItem } from "@/types";
import { formatNumber, formatPrice, normalizeImages, normalizePaintSchema } from "@/lib/utils";
import { getPaintSummary } from "@/lib/constants";

export default function ComparePage() {
  const { items, removeCompare, clearCompare } = useCompare();
  const { t, lang } = useI18n();
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = items.map((i) => i.id).join(",");
    if (!ids) {
      setListings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/listings?ids=${encodeURIComponent(ids)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setListings(d.listings || []))
      .finally(() => setLoading(false));
  }, [items]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 text-center text-slate-500">
        {t.common.loading}
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
          <ArrowLeftRight className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          {t.compare.emptyTitle}
        </h1>
        <p className="text-slate-500 dark:text-slate-400">{t.compare.emptyDesc}</p>
        <Link
          href="/marketplace"
          className="inline-flex px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold"
        >
          {t.compare.goHome}
        </Link>
      </div>
    );
  }

  const [a, b] = listings;
  const paintA = a ? getPaintSummary(normalizePaintSchema(a.paintSchema)) : null;
  const paintB = b ? getPaintSummary(normalizePaintSchema(b.paintSchema)) : null;

  const isBetter = (metric: "price" | "year" | "km" | "horsepower" | "paint", idx: 0 | 1) => {
    if (!a || !b) return false;
    if (metric === "price") return idx === 0 ? a.price < b.price : b.price < a.price;
    if (metric === "year") return idx === 0 ? a.year > b.year : b.year > a.year;
    if (metric === "km") return idx === 0 ? a.km < b.km : b.km < a.km;
    if (metric === "horsepower")
      return idx === 0 ? a.horsepower > b.horsepower : b.horsepower > a.horsepower;
    if (metric === "paint" && paintA && paintB)
      return idx === 0
        ? paintA.issueCount < paintB.issueCount
        : paintB.issueCount < paintA.issueCount;
    return false;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <ArrowLeftRight className="w-7 h-7 text-brand-500" />
            {t.compare.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.compare.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCompare}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-carbon-700 text-sm font-semibold hover:border-red-500 hover:text-red-500 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          {t.compare.floatingClear}
        </button>
      </div>

      {/* Card-based Side by Side Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {listings.map((item, index) => {
          const idx = index as 0 | 1;
          const imgs = normalizeImages(item.images);
          const paint = idx === 0 ? paintA : paintB;
          const fuelLabel =
            t.specs.fuel[item.fuelType as keyof typeof t.specs.fuel] || item.fuelType;
          const transLabel =
            t.specs.trans[item.transmission as keyof typeof t.specs.trans] ||
            item.transmission;

          const rows: {
            label: string;
            value: string;
            better?: boolean;
          }[] = [
            {
              label: t.specs.price,
              value: formatPrice(item.price, lang),
              better: isBetter("price", idx),
            },
            {
              label: t.specs.year,
              value: String(item.year),
              better: isBetter("year", idx),
            },
            {
              label: t.specs.km,
              value: `${formatNumber(item.km, lang)} km`,
              better: isBetter("km", idx),
            },
            {
              label: t.specs.engineCc,
              value: `${item.engineCc} cc`,
            },
            {
              label: t.specs.horsepower,
              value: `${item.horsepower} HP`,
              better: isBetter("horsepower", idx),
            },
            {
              label: `${t.specs.fuelType} / ${t.specs.transmission}`,
              value: `${fuelLabel} • ${transLabel}`,
            },
            {
              label: t.specs.city,
              value: `${item.city}, ${item.district}`,
            },
          ];

          return (
            <div
              key={item.id}
              className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 overflow-hidden shadow-xl flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-carbon-950">
                <img
                  src={imgs[0] || "/api/uploads/seed/yamaha-mt07.jpg"}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeCompare(item.id)}
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-black/65 hover:bg-red-600 text-white text-xs font-bold backdrop-blur-sm transition-colors"
                >
                  {t.compare.remove}
                </button>
              </div>

              <div className="p-6 space-y-5 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold text-brand-500 uppercase tracking-wider">
                    {item.brand} {item.model}
                  </span>
                  <Link
                    href={`/listings/${item.id}`}
                    className="block text-xl font-black text-slate-900 dark:text-white hover:text-brand-500 mt-1"
                  >
                    {item.title}
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {rows.map((row) => (
                    <div
                      key={row.label}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                        row.better
                          ? "bg-emerald-500/10 border-emerald-500/40"
                          : "bg-slate-50 dark:bg-carbon-850 border-slate-100 dark:border-carbon-800"
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {row.label}
                      </span>
                      <span className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                        {row.value}
                        {row.better && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                            <CheckCircle2 className="w-3 h-3" />
                            {t.compare.advantageBadge}
                          </span>
                        )}
                      </span>
                    </div>
                  ))}

                  {/* Paint / Damage Summary Card */}
                  {paint && (
                    <div
                      className={`p-4 rounded-xl border space-y-2 ${
                        isBetter("paint", idx)
                          ? "bg-emerald-500/10 border-emerald-500/40"
                          : "bg-slate-50 dark:bg-carbon-850 border-slate-100 dark:border-carbon-800"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {t.compare.paintSummaryRow}
                        </span>
                        {isBetter("paint", idx) && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white">
                            <CheckCircle2 className="w-3 h-3" />
                            {t.compare.advantageBadge}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <div className="text-base font-black">{paint.original}</div>
                          <div className="text-[10px] font-bold">{t.compare.originalParts}</div>
                        </div>
                        <div className="p-2 rounded-lg bg-amber-400/15 text-amber-600 dark:text-amber-300">
                          <div className="text-base font-black">{paint.local_painted}</div>
                          <div className="text-[10px] font-bold">{t.compare.localParts}</div>
                        </div>
                        <div className="p-2 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400">
                          <div className="text-base font-black">{paint.painted}</div>
                          <div className="text-[10px] font-bold">{t.compare.paintedParts}</div>
                        </div>
                        <div className="p-2 rounded-lg bg-red-500/15 text-red-600 dark:text-red-400">
                          <div className="text-base font-black">{paint.replaced}</div>
                          <div className="text-[10px] font-bold">{t.compare.replacedParts}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  href={`/listings/${item.id}`}
                  className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-center text-sm transition-colors"
                >
                  {t.home.viewListing}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
