"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Calendar,
  ShieldCheck,
  User as UserIcon,
  Bike,
  UserPlus,
  UserCheck,
  Compass,
  Settings,
  Flame,
} from "lucide-react";
import { useI18n } from "@/contexts/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { ListingCard } from "@/components/listings/ListingCard";
import { PostCard } from "@/components/social/PostCard";
import type { ListingItem, ListingSeller, PostItem } from "@/types";
import { formatDate } from "@/lib/utils";

interface RiderProfileData extends ListingSeller {
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
}

export default function SellerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const router = useRouter();

  const [rider, setRider] = useState<RiderProfileData | null>(null);
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [activeTab, setActiveTab] = useState<"posts" | "listings">("posts");
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/sellers/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setRider(d.seller);
          setListings(d.listings || []);
          setPosts(d.posts || []);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleToggleFollow = async () => {
    if (!user) {
      router.push(`/login?redirect=/sellers/${id}`);
      return;
    }
    if (!rider || followBusy) return;
    setFollowBusy(true);
    try {
      const res = await fetch(`/api/riders/${id}/follow`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setRider((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: data.following,
                followersCount: data.followersCount,
              }
            : null
        );
      }
    } finally {
      setFollowBusy(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500">{t.common.loading}</div>;
  }

  if (!rider) {
    return <div className="p-12 text-center text-slate-500">{t.home.noResults}</div>;
  }

  const isMe = user?.id === rider.id;
  const statusKey = (rider.ridingStatus || "available") as keyof typeof t.social.statuses;
  const statusLabel = t.social.statuses[statusKey] || t.social.statuses.available;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Rider Profile Header Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {rider.avatarUrl ? (
              <img
                src={rider.avatarUrl}
                alt={rider.fullName}
                className="w-24 h-24 rounded-full object-cover border-4 border-brand-500/40 shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center border-4 border-brand-500/20 shrink-0">
                <UserIcon className="w-10 h-10" />
              </div>
            )}

            <div className="text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.seller.verifiedIndividual}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-500/15 text-brand-600 dark:text-brand-400">
                  {statusLabel}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                {rider.fullName}
              </h1>

              {rider.bio && (
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                  {rider.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400 pt-1">
                {rider.bikeInfo && (
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                    <Bike className="w-4 h-4 text-brand-500" />
                    {rider.bikeInfo}
                  </span>
                )}
                {rider.ridingStyle && (
                  <span className="inline-flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-brand-500" />
                    {rider.ridingStyle}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                  {rider.isLocationVisible && rider.locationLabel
                    ? rider.locationLabel
                    : rider.city}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-brand-500" />
                  {t.seller.memberSince}: {formatDate(rider.createdAt, lang)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="shrink-0">
            {isMe ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-carbon-700 hover:border-brand-500 text-sm font-bold transition-colors"
              >
                <Settings className="w-4 h-4 text-brand-500" />
                {t.dashboard.tabs.profile}
              </Link>
            ) : (
              <button
                type="button"
                disabled={followBusy}
                onClick={handleToggleFollow}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold transition-all ${
                  rider.isFollowing
                    ? "bg-slate-100 dark:bg-carbon-800 text-slate-800 dark:text-white border border-slate-300 dark:border-carbon-700 hover:border-red-500 hover:text-red-500"
                    : "bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/25"
                }`}
              >
                {rider.isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    {t.social.following}
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    {t.social.follow}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-slate-100 dark:border-carbon-800">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-carbon-850 text-center">
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {posts.length}
            </div>
            <div className="text-xs font-bold text-slate-500">{t.social.postsTab}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-carbon-850 text-center">
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {rider.followersCount}
            </div>
            <div className="text-xs font-bold text-slate-500">{t.social.followers}</div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-carbon-850 text-center">
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {rider.followingCount}
            </div>
            <div className="text-xs font-bold text-slate-500">
              {t.social.followingCount}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-carbon-850 text-center">
            <div className="text-xl font-black text-brand-500">{listings.length}</div>
            <div className="text-xs font-bold text-slate-500">{t.social.listingsTab}</div>
          </div>
        </div>
      </div>

      {/* Tabs: Posts | Bikes for Sale */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("posts")}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold transition-colors ${
            activeTab === "posts"
              ? "bg-brand-500 text-white shadow-md shadow-brand-500/20"
              : "bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Flame className="w-4 h-4" />
          {t.social.postsTab} ({posts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("listings")}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold transition-colors ${
            activeTab === "listings"
              ? "bg-brand-500 text-white shadow-md shadow-brand-500/20"
              : "bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Bike className="w-4 h-4" />
          {t.social.listingsTab} ({listings.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "posts" ? (
        <section className="max-w-3xl space-y-5">
          {posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-10 text-center text-sm text-slate-500">
              {t.social.noUserPosts}
            </div>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onDeleted={(pid) =>
                  setPosts((prev) => prev.filter((p) => p.id !== pid))
                }
              />
            ))
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-10 text-center text-sm text-slate-500">
              {t.seller.noActiveListings}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
