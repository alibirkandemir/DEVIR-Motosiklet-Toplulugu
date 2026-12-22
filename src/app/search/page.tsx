"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  UserCheck,
  MapPin,
  Bike,
  Compass,
  Users,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { RIDING_STYLES, TURKEY_CITIES } from "@/lib/constants";

interface SearchRiderItem {
  id: string;
  fullName: string;
  city: string;
  avatarUrl: string | null;
  bio: string | null;
  bikeInfo: string | null;
  ridingStyle: string | null;
  ridingStatus: string | null;
  locationLabel: string | null;
  createdAt: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  listingsCount: number;
  isFollowing: boolean;
}

const STATUS_BADGE: Record<string, string> = {
  riding: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  available: "bg-brand-500/15 text-brand-600 dark:text-brand-400",
  break: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
  garage: "bg-slate-500/15 text-slate-500 dark:text-slate-400",
  emergency: "bg-red-600 text-white animate-pulse",
};

export default function SearchRidersPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [style, setStyle] = useState("");
  const [riders, setRiders] = useState<SearchRiderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchRiders = useCallback(async (q: string, c: string, s: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (c) params.set("city", c);
      if (s) params.set("style", s);
      const res = await fetch(`/api/riders/search?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setRiders(data.riders || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchRiders(query, city, style);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, city, style, fetchRiders]);

  const handleToggleFollow = async (riderId: string) => {
    if (!user) {
      router.push("/login?redirect=/search");
      return;
    }
    if (busyId) return;
    setBusyId(riderId);
    try {
      const res = await fetch(`/api/riders/${riderId}/follow`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setRiders((prev) =>
          prev.map((r) =>
            r.id === riderId
              ? {
                  ...r,
                  isFollowing: data.following,
                  followersCount: data.followersCount,
                }
              : r
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const getStatusLabel = (st?: string | null) => {
    const key = (st || "available") as keyof typeof t.social.statuses;
    return t.social.statuses[key] || t.social.statuses.available;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Hero Search Header */}
      <section className="rounded-3xl bg-gradient-to-br from-carbon-900 via-carbon-850 to-carbon-950 border border-carbon-800 p-6 sm:p-8 text-white shadow-xl space-y-5 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30">
            <Users className="w-3.5 h-3.5" />
            {lang === "tr" ? "Sürücü Keşfet & Takipleş" : "Discover & Follow Riders"}
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            {lang === "tr" ? "Sürücü Ara" : "Search Riders"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            {lang === "tr"
              ? "Kullanıcı adı, motosiklet modeli veya şehir yazarak diğer motorcuları bul, profillerini incele ve takipleş."
              : "Find fellow motorcyclists by name, bike model, or city — inspect profiles and follow each other."}
          </p>
        </div>

        {/* Search & Filters Row */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "tr"
                  ? "İsim, motosiklet veya konum ara... (Örn: Ahmet, MT-07, İzmir)"
                  : "Search by name, bike, or location..."
              }
              className="w-full pl-10 pr-9 py-3 rounded-2xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-brand-500 focus:bg-white/15 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-3 rounded-2xl bg-white/10 border border-white/15 text-sm text-white focus:border-brand-500 focus:outline-none"
            >
              <option value="" className="bg-carbon-900">
                {t.filters.allCities}
              </option>
              {Object.keys(TURKEY_CITIES).map((c) => (
                <option key={c} value={c} className="bg-carbon-900">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="w-full px-3.5 py-3 rounded-2xl bg-white/10 border border-white/15 text-sm text-white focus:border-brand-500 focus:outline-none"
            >
              <option value="" className="bg-carbon-900">
                {lang === "tr" ? "Tüm Sürüş Tarzları" : "All Riding Styles"}
              </option>
              {RIDING_STYLES.map((st) => (
                <option key={st} value={st} className="bg-carbon-900">
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-slate-600 dark:text-slate-400">
          {riders.length} {lang === "tr" ? "sürücü bulundu" : "riders found"}
        </p>
        {(query || city || style) && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCity("");
              setStyle("");
            }}
            className="text-xs font-bold text-brand-500 hover:underline"
          >
            {t.home.clearFilters}
          </button>
        )}
      </div>

      {/* Riders Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-52 rounded-3xl bg-slate-200 dark:bg-carbon-800 animate-pulse"
            />
          ))}
        </div>
      ) : riders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-carbon-700 p-12 text-center text-sm font-semibold text-slate-500">
          {lang === "tr"
            ? "Aramanızla eşleşen sürücü bulunamadı."
            : "No riders match your search."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {riders.map((r) => {
            const isMe = user?.id === r.id;
            return (
              <div
                key={r.id}
                className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 flex flex-col justify-between gap-4 hover:border-brand-500/40 transition-all shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/sellers/${r.id}`}
                      className="flex items-center gap-3 min-w-0 group"
                    >
                      {r.avatarUrl ? (
                        <img
                          src={r.avatarUrl}
                          alt={r.fullName}
                          className="w-12 h-12 rounded-full object-cover border-2 border-brand-500/40 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center shrink-0">
                          <UserIcon className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="font-black text-base text-slate-900 dark:text-white group-hover:text-brand-500 truncate">
                          {r.fullName}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                          {r.locationLabel || r.city}
                        </p>
                      </div>
                    </Link>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                        STATUS_BADGE[r.ridingStatus || "available"] || STATUS_BADGE.available
                      }`}
                    >
                      {getStatusLabel(r.ridingStatus)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {r.bikeInfo && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold">
                        <Bike className="w-3.5 h-3.5" />
                        {r.bikeInfo}
                      </span>
                    )}
                    {r.ridingStyle && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-slate-300 font-semibold">
                        <Compass className="w-3.5 h-3.5 text-brand-500" />
                        {r.ridingStyle}
                      </span>
                    )}
                  </div>

                  {r.bio && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {r.bio}
                    </p>
                  )}
                </div>

                {/* Stats + Follow CTA */}
                <div className="pt-3 border-t border-slate-100 dark:border-carbon-800 space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-carbon-850">
                      <div className="font-black text-slate-900 dark:text-white">
                        {r.followersCount}
                      </div>
                      <div className="text-[10px] text-slate-500">{t.social.followers}</div>
                    </div>
                    <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-carbon-850">
                      <div className="font-black text-slate-900 dark:text-white">
                        {r.postsCount}
                      </div>
                      <div className="text-[10px] text-slate-500">{t.social.postsTab}</div>
                    </div>
                    <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-carbon-850">
                      <div className="font-black text-brand-500">{r.listingsCount}</div>
                      <div className="text-[10px] text-slate-500">
                        {lang === "tr" ? "İlan" : "Bikes"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/sellers/${r.id}`}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-carbon-700 hover:border-brand-500 text-center text-xs font-extrabold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {t.map.viewProfile}
                    </Link>

                    {!isMe && (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleToggleFollow(r.id)}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                          r.isFollowing
                            ? "bg-slate-100 dark:bg-carbon-800 text-slate-800 dark:text-white border border-slate-300 dark:border-carbon-700 hover:border-red-500 hover:text-red-500"
                            : "bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/20"
                        }`}
                      >
                        {r.isFollowing ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            {t.social.following}
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            {t.social.follow}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
