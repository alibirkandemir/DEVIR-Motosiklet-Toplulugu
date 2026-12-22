"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bike,
  Camera,
  MapPin,
  Navigation,
  Send,
  Sparkles,
  Users,
  X,
  User as UserIcon,
  ArrowRight,
  Flame,
} from "lucide-react";
import type { ListingItem, PostItem, RiderLocationItem } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { PostCard } from "./PostCard";
import { formatPrice, normalizeImages } from "@/lib/utils";

const STATUS_BADGE: Record<string, string> = {
  riding: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  available: "bg-brand-500/15 text-brand-600 dark:text-brand-400",
  break: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
  garage: "bg-slate-500/15 text-slate-500 dark:text-slate-400",
  emergency: "bg-red-600 text-white animate-pulse",
};

export function SocialFeedClient() {
  const { user } = useAuth();
  const { t, lang } = useI18n();

  const [feedMode, setFeedMode] = useState<"all" | "following">("all");
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [riders, setRiders] = useState<RiderLocationItem[]>([]);
  const [featuredBikes, setFeaturedBikes] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Composer state
  const [content, setContent] = useState("");
  const [bikeTag, setBikeTag] = useState("");
  const [location, setLocation] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [composerErr, setComposerErr] = useState("");

  useEffect(() => {
    if (user?.bikeInfo && !bikeTag) {
      setBikeTag(user.bikeInfo);
    }
    if (user?.locationLabel && !location) {
      setLocation(user.locationLabel);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/posts?feed=${feedMode}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } finally {
      setLoading(false);
    }
  }, [feedMode]);

  useEffect(() => {
    loadFeed();
    const onEmergency = () => loadFeed();
    window.addEventListener("devir:emergency-changed", onEmergency);
    return () => window.removeEventListener("devir:emergency-changed", onEmergency);
  }, [loadFeed]);

  useEffect(() => {
    Promise.all([
      fetch("/api/riders/locations", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : { riders: [] }
      ),
      fetch("/api/listings?featured=true", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : { listings: [] }
      ),
    ]).then(([locData, listData]) => {
      setRiders((locData.riders || []).slice(0, 6));
      setFeaturedBikes((listData.listings || []).slice(0, 3));
    });
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setComposerErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.urls?.[0]) {
        setImageUrl(data.urls[0]);
      } else {
        setComposerErr(data.error || t.common.error);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAttachGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        if (!location.trim()) {
          setLocation(`${lat.toFixed(3)}, ${lng.toFixed(3)}`);
        }
      },
      () => {
        setComposerErr(t.map.gpsError);
      }
    );
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !imageUrl) return;
    setPosting(true);
    setComposerErr("");
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          imageUrl: imageUrl || null,
          bikeTag: bikeTag.trim() || null,
          location: location.trim() || null,
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setComposerErr(data.error || t.common.error);
        return;
      }
      setPosts((prev) => [data.post, ...prev]);
      setContent("");
      setImageUrl("");
      setCoords(null);
    } finally {
      setPosting(false);
    }
  };

  const getStatusLabel = (st?: string | null) => {
    const key = (st || "available") as keyof typeof t.social.statuses;
    return t.social.statuses[key] || t.social.statuses.available;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Feed Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Compact Community Header + Tabs */}
          <div className="rounded-3xl bg-gradient-to-br from-carbon-900 via-carbon-850 to-carbon-950 border border-carbon-800 p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30">
                  <Flame className="w-3.5 h-3.5" />
                  {t.brand.tagline}
                </span>
                <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
                  {t.social.feedTitle}
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  {t.social.feedSubtitle}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/map"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/25 transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  {t.nav.riderMap}
                </Link>
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-extrabold border border-white/15 transition-colors"
                >
                  <Bike className="w-4 h-4 text-brand-400" />
                  {t.nav.marketplace}
                </Link>
              </div>
            </div>
          </div>

          {/* Post Composer */}
          {user ? (
            <form
              onSubmit={handleCreatePost}
              className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 space-y-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-11 h-11 rounded-full object-cover border-2 border-brand-500/40 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center shrink-0">
                    <UserIcon className="w-5 h-5" />
                  </div>
                )}
                <textarea
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={t.social.composerPlaceholder}
                  className="flex-1 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-850 px-4 py-3 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none resize-none"
                />
              </div>

              {imageUrl && (
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-carbon-700 max-h-72 bg-carbon-950">
                  <img src={imageUrl} alt="" className="w-full max-h-72 object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/75 text-white hover:bg-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <Bike className="w-4 h-4 text-brand-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bikeTag}
                    onChange={(e) => setBikeTag(e.target.value)}
                    placeholder={t.social.bikeTagPlaceholder}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-850 text-xs text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-emerald-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={t.social.locationPlaceholder}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-850 text-xs text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {composerErr && (
                <p className="text-xs font-bold text-red-500">{composerErr}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-carbon-800">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-carbon-800 hover:bg-brand-500/15 hover:text-brand-500 text-xs font-bold cursor-pointer transition-colors">
                    <Camera className="w-4 h-4 text-brand-500" />
                    {uploading ? t.wizard.uploading : t.social.addPhoto}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleAttachGps}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-carbon-800 hover:bg-emerald-500/15 hover:text-emerald-500 text-xs font-bold transition-colors"
                  >
                    <Navigation className="w-4 h-4 text-emerald-500" />
                    {t.social.useGps}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={posting || (!content.trim() && !imageUrl)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-brand-500/25 transition-all"
                >
                  <Send className="w-4 h-4" />
                  {posting ? t.social.sharing : t.social.sharePost}
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t.social.loginToPost}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-carbon-700 text-xs font-extrabold"
                >
                  {t.nav.register}
                </Link>
              </div>
            </div>
          )}

          {/* Feed Filter Tabs */}
          {user && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFeedMode("all")}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors ${
                  feedMode === "all"
                    ? "bg-brand-500 text-white shadow-sm"
                    : "bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {t.social.allPosts}
              </button>
              <button
                type="button"
                onClick={() => setFeedMode("following")}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors ${
                  feedMode === "following"
                    ? "bg-brand-500 text-white shadow-sm"
                    : "bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {t.social.followingPosts}
              </button>
            </div>
          )}

          {/* Posts List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-3xl bg-slate-200 dark:bg-carbon-800 animate-pulse"
                />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-carbon-700 p-12 text-center text-sm font-semibold text-slate-500">
              {t.social.noPosts}
            </div>
          ) : (
            <div className="space-y-5">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onDeleted={(id) =>
                    setPosts((prev) => prev.filter((p) => p.id !== id))
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Sidebar: Live Riders + Featured Bikes */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          {/* Active Riders on Map */}
          <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-500" />
                {t.social.nearbyRiders}
              </h2>
              <Link
                href="/map"
                className="text-xs font-bold text-brand-500 hover:underline inline-flex items-center gap-1"
              >
                {t.social.openMap}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {riders.map((r) => (
                <Link
                  key={r.id}
                  href={`/sellers/${r.id}`}
                  className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-carbon-850 transition-colors"
                >
                  {r.avatarUrl ? (
                    <img
                      src={r.avatarUrl}
                      alt={r.fullName}
                      className="w-10 h-10 rounded-full object-cover shrink-0 border border-brand-500/30"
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
                          STATUS_BADGE[r.ridingStatus || "available"] || STATUS_BADGE.available
                        }`}
                      >
                        {getStatusLabel(r.ridingStatus)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {r.bikeInfo || r.city} • {r.locationLabel || r.city}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <Link
              href="/map"
              className="w-full py-2.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600 text-emerald-600 dark:text-emerald-400 hover:text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              <MapPin className="w-4 h-4" />
              {t.social.openMap}
            </Link>
          </div>

          {/* Featured Motorcycles for Sale */}
          <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                {t.social.featuredBikes}
              </h2>
              <Link
                href="/marketplace"
                className="text-xs font-bold text-brand-500 hover:underline inline-flex items-center gap-1"
              >
                {t.social.viewMarketplace}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {featuredBikes.map((bike) => {
                const cover =
                  normalizeImages(bike.images)[0] || "/api/uploads/seed/yamaha-mt07.jpg";
                return (
                  <Link
                    key={bike.id}
                    href={`/listings/${bike.id}`}
                    className="flex items-center gap-3 p-2 rounded-2xl hover:bg-slate-50 dark:hover:bg-carbon-850 transition-colors group"
                  >
                    <img
                      src={cover}
                      alt={bike.title}
                      className="w-20 h-16 rounded-xl object-cover shrink-0 bg-carbon-950"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-brand-500">
                        {bike.brand} {bike.model} • {bike.year}
                      </p>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate group-hover:text-brand-500">
                        {bike.title}
                      </p>
                      <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {formatPrice(bike.price, lang)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
