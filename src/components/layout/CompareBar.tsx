"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, X } from "lucide-react";
import { useCompare } from "@/contexts/CompareContext";
import { useI18n } from "@/contexts/I18nContext";
import { formatPrice } from "@/lib/utils";

export function CompareBar() {
  const { items, removeCompare, clearCompare } = useCompare();
  const { t, lang } = useI18n();
  const pathname = usePathname();

  if (items.length === 0 || pathname === "/compare") return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl">
      <div className="rounded-2xl border border-brand-500/40 bg-white/95 dark:bg-carbon-900/95 backdrop-blur-xl shadow-2xl shadow-black/30 p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2.5 rounded-xl bg-slate-100 dark:bg-carbon-800 px-2.5 py-1.5 min-w-0 max-w-[220px]"
            >
              <img
                src={item.image}
                alt={item.title}
                className="w-12 h-8 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {item.brand} {item.model}
                </p>
                <p className="text-[11px] font-semibold text-brand-500">
                  {formatPrice(item.price, lang)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeCompare(item.id)}
                className="p-1 rounded-md text-slate-400 hover:text-red-500"
                aria-label={t.compare.remove}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {items.length === 1 && (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-carbon-700 px-3 py-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              + {t.compare.floatingEmptySlot}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={clearCompare}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
          >
            {t.compare.floatingClear}
          </button>
          <Link
            href="/compare"
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              items.length === 2
                ? "bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/25"
                : "bg-slate-200 dark:bg-carbon-700 text-slate-500 dark:text-slate-400"
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            {t.compare.floatingCompareNow} ({items.length}/2)
          </Link>
        </div>
      </div>
    </div>
  );
}
