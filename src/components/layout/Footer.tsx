"use client";

import React from "react";
import Link from "next/link";
import { DevirLogo } from "./Header";
import { useI18n } from "@/contexts/I18nContext";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-md">
          <div className="flex items-center gap-2.5">
            <DevirLogo className="h-8 w-8" />
            <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {t.brand.name}
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.brand.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-400">
          <Link href="/" className="hover:text-brand-500 transition-colors">
            {t.nav.feed}
          </Link>
          <Link href="/map" className="hover:text-brand-500 transition-colors">
            {t.nav.riderMap}
          </Link>
          <Link href="/search" className="hover:text-brand-500 transition-colors">
            {t.nav.searchRiders}
          </Link>
          <Link href="/marketplace" className="hover:text-brand-500 transition-colors">
            {t.nav.marketplace}
          </Link>
          <Link href="/compare" className="hover:text-brand-500 transition-colors">
            {t.nav.compare}
          </Link>
          <Link href="/listings/new" className="hover:text-brand-500 transition-colors">
            {t.nav.postListing}
          </Link>
        </div>
      </div>
    </footer>
  );
}
