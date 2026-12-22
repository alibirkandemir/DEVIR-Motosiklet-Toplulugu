"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  X,
  Bike,
  Sparkles,
  Flame,
  RotateCcw,
} from "lucide-react";
import type { ListingItem } from "@/types";
import { useI18n } from "@/contexts/I18nContext";
import { ListingCard } from "./ListingCard";
import {
  MOTORCYCLE_BRANDS,
  TURKEY_CITIES,
  FUEL_TYPES,
  TRANSMISSIONS,
} from "@/lib/constants";

interface FilterState {
  q: string;
  brand: string;
  model: string;
  minPrice: string;
  maxPrice: string;
  minYear: string;
  maxYear: string;
  minKm: string;
  maxKm: string;
  minCc: string;
  maxCc: string;
  fuelType: string;
  transmission: string;
  city: string;
  district: string;
  paintFree: boolean;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = {
  q: "",
  brand: "",
  model: "",
  minPrice: "",
  maxPrice: "",
  minYear: "",
  maxYear: "",
  minKm: "",
  maxKm: "",
  minCc: "",
  maxCc: "",
  fuelType: "",
  transmission: "",
  city: "",
  district: "",
  paintFree: false,
  sort: "newest",
};

export function HomeClient() {
  const { t } = useI18n();

  const [filters, setFilters] = useState<FilterState>({ ...DEFAULT_FILTERS });
  const [searchInput, setSearchInput] = useState("");
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchListings = useCallback(async (f: FilterState) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f.q) params.set("q", f.q);
      if (f.brand) params.set("brand", f.brand);
      if (f.model) params.set("model", f.model);
      if (f.minPrice) params.set("minPrice", f.minPrice);
      if (f.maxPrice) params.set("maxPrice", f.maxPrice);
      if (f.minYear) params.set("minYear", f.minYear);
      if (f.maxYear) params.set("maxYear", f.maxYear);
      if (f.minKm) params.set("minKm", f.minKm);
      if (f.maxKm) params.set("maxKm", f.maxKm);
      if (f.minCc) params.set("minCc", f.minCc);
      if (f.maxCc) params.set("maxCc", f.maxCc);
      if (f.fuelType) params.set("fuelType", f.fuelType);
      if (f.transmission) params.set("transmission", f.transmission);
      if (f.city) params.set("city", f.city);
      if (f.district) params.set("district", f.district);
      if (f.paintFree) params.set("paintFree", "true");
      if (f.sort) params.set("sort", f.sort);

      const res = await fetch(`/api/listings?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings(filters);
  }, [filters, fetchListings]);

  const availableBrands = useMemo(() => Object.keys(MOTORCYCLE_BRANDS).sort(), []);

  const availableModels = useMemo(() => {
    if (!filters.brand) return [];
    return MOTORCYCLE_BRANDS[filters.brand] || [];
  }, [filters.brand]);

  const availableDistricts = useMemo(() => {
    return filters.city ? TURKEY_CITIES[filters.city] || [] : [];
  }, [filters.city]);

  const featuredListings = useMemo(
    () => listings.filter((l) => l.isFeatured).slice(0, 3),
    [listings]
  );
  const urgentListings = useMemo(
    () => listings.filter((l) => l.isUrgent).slice(0, 3),
    [listings]
  );

  const hasActiveFilters = useMemo(() => {
    return Boolean(
      filters.q ||
        filters.brand ||
        filters.model ||
        filters.minPrice ||
        filters.maxPrice ||
        filters.minYear ||
        filters.maxYear ||
        filters.minKm ||
        filters.maxKm ||
        filters.minCc ||
        filters.maxCc ||
        filters.fuelType ||
        filters.transmission ||
        filters.city ||
        filters.district ||
        filters.paintFree
    );
  }, [filters]);

  const resetFilters = () => {
    setSearchInput("");
    setFilters({ ...DEFAULT_FILTERS });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, q: searchInput.trim() }));
  };

  const filterForm = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-brand-500" />
          {t.home.filters}
        </h3>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.filters.reset}
          </button>
        )}
      </div>

      {/* Paint Free Toggle */}
      <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.paintFree}
          onChange={(e) => setFilters((prev) => ({ ...prev, paintFree: e.target.checked }))}
          className="w-4 h-4 rounded accent-emerald-500"
        />
        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
          {t.filters.paintFreeOnly}
        </span>
      </label>

      {/* Brand & Model */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
          {t.filters.brand}
        </label>
        <select
          value={filters.brand}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, brand: e.target.value, model: "" }))
          }
          className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
        >
          <option value="">{t.filters.allBrands}</option>
          {availableBrands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {filters.brand && (
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.filters.model}
          </label>
          <select
            value={filters.model}
            onChange={(e) => setFilters((prev) => ({ ...prev, model: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
          >
            <option value="">{t.filters.allModels}</option>
            {availableModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
          {t.filters.priceRange}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder={t.filters.minPrice}
            value={filters.minPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
          <input
            type="number"
            placeholder={t.filters.maxPrice}
            value={filters.maxPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Year Range */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
          {t.filters.yearRange}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder={t.filters.minYear}
            value={filters.minYear}
            onChange={(e) => setFilters((prev) => ({ ...prev, minYear: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
          <input
            type="number"
            placeholder={t.filters.maxYear}
            value={filters.maxYear}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxYear: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* KM Range */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
          {t.filters.kmRange}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder={t.filters.minKm}
            value={filters.minKm}
            onChange={(e) => setFilters((prev) => ({ ...prev, minKm: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
          <input
            type="number"
            placeholder={t.filters.maxKm}
            value={filters.maxKm}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxKm: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Engine CC Range */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
          {t.filters.engineCcRange}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder={t.filters.minCc}
            value={filters.minCc}
            onChange={(e) => setFilters((prev) => ({ ...prev, minCc: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
          <input
            type="number"
            placeholder={t.filters.maxCc}
            value={filters.maxCc}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxCc: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Fuel & Transmission */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.filters.fuelType}
          </label>
          <select
            value={filters.fuelType}
            onChange={(e) => setFilters((prev) => ({ ...prev, fuelType: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="">{t.filters.allFuels}</option>
            {FUEL_TYPES.map((ft) => (
              <option key={ft} value={ft}>
                {t.specs.fuel[ft]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.filters.transmission}
          </label>
          <select
            value={filters.transmission}
            onChange={(e) => setFilters((prev) => ({ ...prev, transmission: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
          >
            <option value="">{t.filters.allTransmissions}</option>
            {TRANSMISSIONS.map((tr) => (
              <option key={tr} value={tr}>
                {t.specs.trans[tr]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* City & District */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
          {t.filters.city}
        </label>
        <select
          value={filters.city}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, city: e.target.value, district: "" }))
          }
          className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
        >
          <option value="">{t.filters.allCities}</option>
          {Object.keys(TURKEY_CITIES).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filters.city && (
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.filters.district}
          </label>
          <select
            value={filters.district}
            onChange={(e) => setFilters((prev) => ({ ...prev, district: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
          >
            <option value="">{t.filters.allDistricts}</option>
            {availableDistricts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-carbon-900 via-carbon-850 to-carbon-950 border border-carbon-800 p-6 sm:p-10 text-white shadow-2xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-brand-500/15 text-brand-400 border border-brand-500/30">
            <Bike className="w-3.5 h-3.5" />
            {t.nav.marketplace}
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {t.home.heroTitle}{" "}
            <span className="text-brand-500">{t.home.heroHighlight}</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            {t.home.heroDesc}
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t.home.searchPlaceholder}
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 focus:border-brand-500 focus:bg-white/15 focus:outline-none text-sm sm:text-base"
              />
            </div>
            <button
              type="submit"
              className="px-7 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm sm:text-base shadow-lg shadow-brand-500/30 transition-all"
            >
              {t.home.searchBtn}
            </button>
          </form>

          {/* Quick Popular Brand Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, brand: "", model: "" }))}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filters.brand === ""
                  ? "bg-brand-500 text-white shadow-md shadow-brand-500/30"
                  : "bg-white/10 text-slate-300 hover:bg-white/15"
              }`}
            >
              {t.filters.allBrands}
            </button>
            {["Yamaha", "Honda", "Kawasaki", "Bajaj", "KTM", "BMW", "Ducati"].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, brand: b, model: "" }))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  filters.brand === b
                    ? "bg-brand-500 text-white shadow-md shadow-brand-500/30"
                    : "bg-white/10 text-slate-300 hover:bg-white/15"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Showcase */}
      {!hasActiveFilters && featuredListings.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-500" />
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {t.home.featuredTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.map((item) => (
              <ListingCard key={`feat-${item.id}`} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Urgent Showcase */}
      {!hasActiveFilters && urgentListings.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-red-500" />
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {t.home.urgentTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {urgentListings.map((item) => (
              <ListingCard key={`urg-${item.id}`} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Main Explore Section */}
      <section className="flex flex-col lg:flex-row gap-8 items-start">
        <aside className="hidden lg:block w-72 shrink-0 rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 sticky top-20">
          {filterForm}
        </aside>

        <div className="flex-1 w-full space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                {t.home.allListingsTitle}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {listings.length} {t.home.resultsCount}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-sm font-bold text-slate-800 dark:text-white"
              >
                <SlidersHorizontal className="w-4 h-4 text-brand-500" />
                {t.home.filters}
              </button>

              <select
                value={filters.sort}
                onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value }))}
                aria-label={t.home.sortBy}
                className="rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2 text-sm font-semibold text-slate-800 dark:text-white focus:border-brand-500 focus:outline-none"
              >
                <option value="newest">{t.home.sortNewest}</option>
                <option value="price_asc">{t.home.sortPriceAsc}</option>
                <option value="price_desc">{t.home.sortPriceDesc}</option>
                <option value="km_asc">{t.home.sortKmAsc}</option>
                <option value="year_desc">{t.home.sortYearDesc}</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-2xl bg-slate-200 dark:bg-carbon-800 animate-pulse"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-12 text-center space-y-4">
              <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
                {t.home.noResults}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold"
              >
                {t.home.clearFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {listings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-sm bg-white dark:bg-carbon-900 h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="font-black text-lg text-slate-900 dark:text-white">
                {t.home.filters}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-carbon-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterForm}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="mt-6 w-full py-3 rounded-xl bg-brand-500 text-white font-bold"
            >
              {t.home.applyFilters}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
