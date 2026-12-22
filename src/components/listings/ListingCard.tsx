"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  ArrowLeftRight,
  MapPin,
  Gauge,
  Calendar,
  Fuel,
  ShieldCheck,
  Flame,
  Sparkles,
  Handshake,
} from "lucide-react";
import type { ListingItem } from "@/types";
import { useI18n } from "@/contexts/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCompare } from "@/contexts/CompareContext";
import { formatNumber, formatPrice, normalizeImages, normalizePaintSchema } from "@/lib/utils";
import { getPaintSummary } from "@/lib/constants";

export function ListingCard({ listing }: { listing: ListingItem }) {
  const { t, lang } = useI18n();
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const { isSelected, toggleCompare } = useCompare();
  const router = useRouter();

  const images = normalizeImages(listing.images);
  const cover = images[0] || "/api/uploads/seed/yamaha-mt07.jpg";
  const paint = normalizePaintSchema(listing.paintSchema);
  const paintSummary = getPaintSummary(paint);
  const favorited = favoriteIds.includes(listing.id);
  const compared = isSelected(listing.id);
  const hasAcceptedOffer = Boolean(listing.offers && listing.offers.length > 0);

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      router.push(`/login?redirect=/listings/${listing.id}`);
      return;
    }
    await toggleFavorite(listing.id);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare({
      id: listing.id,
      title: listing.title,
      brand: listing.brand,
      model: listing.model,
      price: listing.price,
      image: cover,
    });
    if (!res.ok && res.reason === "max_two") {
      alert(t.compare.maxTwoAlert);
    }
  };

  const fuelLabel =
    t.specs.fuel[listing.fuelType as keyof typeof t.specs.fuel] || listing.fuelType;
  const transLabel =
    t.specs.trans[listing.transmission as keyof typeof t.specs.trans] || listing.transmission;

  return (
    <div
      className={`group relative rounded-2xl overflow-hidden flex flex-col bg-white dark:bg-carbon-900 border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${
        listing.isFeatured
          ? "border-brand-500/70 shadow-lg shadow-brand-500/10 ring-1 ring-brand-500/20"
          : "border-slate-200 dark:border-carbon-800 hover:border-brand-500/50"
      }`}
    >
      {/* Image Header */}
      <Link href={`/listings/${listing.id}`} className="relative aspect-[16/10] overflow-hidden bg-carbon-950 block">
        <img
          src={cover}
          alt={listing.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {hasAcceptedOffer && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-500 text-slate-950 shadow-md">
              <Handshake className="w-3 h-3" />
              {t.home.badgeOfferAccepted}
            </span>
          )}
          {listing.isFeatured && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-500 text-white shadow-md">
              <Sparkles className="w-3 h-3" />
              {t.home.badgeFeatured}
            </span>
          )}
          {listing.isUrgent && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-600 text-white shadow-md">
              <Flame className="w-3 h-3" />
              {t.home.badgeUrgent}
            </span>
          )}
          {paintSummary.isPaintFree && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600/90 text-white backdrop-blur-sm">
              <ShieldCheck className="w-3 h-3" />
              {t.home.badgePaintFree}
            </span>
          )}
        </div>

        {/* Top Right Favorite Button */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={favorited ? t.detail.removeFavorite : t.detail.addFavorite}
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all ${
            favorited
              ? "bg-red-500 text-white shadow-md"
              : "bg-black/45 text-white hover:bg-black/70"
          }`}
        >
          <Heart className={`w-4 h-4 ${favorited ? "fill-current" : ""}`} />
        </button>

        {/* Bottom Price Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <span className="text-xl font-black tracking-tight text-white drop-shadow">
            {formatPrice(listing.price, lang)}
          </span>
          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-black/55 text-slate-200 backdrop-blur-sm">
            {listing.engineCc} cc
          </span>
        </div>
      </Link>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-brand-500 mb-1">
            <span>
              {listing.brand} {listing.model}
            </span>
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {listing.city}, {listing.district}
            </span>
          </div>
          <Link
            href={`/listings/${listing.id}`}
            className="text-base font-bold text-slate-900 dark:text-white line-clamp-2 hover:text-brand-500 transition-colors"
          >
            {listing.title}
          </Link>
        </div>

        {/* Key Specs Grid */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-carbon-800 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-brand-500 shrink-0" />
            <span className="font-semibold">{listing.year}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Gauge className="w-3.5 h-3.5 text-brand-500 shrink-0" />
            <span className="font-semibold truncate">
              {formatNumber(listing.km, lang)} km
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Fuel className="w-3.5 h-3.5 text-brand-500 shrink-0" />
            <span className="font-semibold truncate">{fuelLabel}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-carbon-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {listing.engineCc} cc • {listing.horsepower} HP • {transLabel}
          </span>
          <button
            type="button"
            onClick={handleCompare}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
              compared
                ? "bg-brand-500 text-white"
                : "bg-slate-100 dark:bg-carbon-800 text-slate-700 dark:text-slate-300 hover:bg-brand-500/15 hover:text-brand-500"
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {compared ? t.home.comparedBtn : t.home.compareBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
