"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Heart,
  ArrowLeftRight,
  Phone,
  MessageCircle,
  Send,
  Handshake,
  Flag,
  MapPin,
  Calendar,
  Gauge,
  Fuel,
  Settings,
  Zap,
  Palette,
  Flame,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  User as UserIcon,
  CheckCircle2,
  AlertTriangle,
  Video,
} from "lucide-react";
import type { ListingItem } from "@/types";
import { useI18n } from "@/contexts/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCompare } from "@/contexts/CompareContext";
import { PaintSchemaSVG } from "@/components/paint/PaintSchemaSVG";
import {
  cleanPhoneForWhatsApp,
  formatDate,
  formatNumber,
  formatPrice,
  normalizeImages,
  normalizePaintSchema,
} from "@/lib/utils";
import { REPORT_REASONS } from "@/lib/constants";

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t, lang } = useI18n();
  const { user, favoriteIds, toggleFavorite } = useAuth();
  const { isSelected, toggleCompare } = useCompare();
  const router = useRouter();

  const [listing, setListing] = useState<ListingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  // Modals
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState("");
  const [offerNote, setOfferNote] = useState("");
  const [offerMsg, setOfferMsg] = useState("");

  const [msgOpen, setMsgOpen] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [msgStatus, setMsgStatus] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reportStatus, setReportStatus] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/listings/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.listing) {
          setListing(d.listing);
          setOfferAmount(String(Math.round(d.listing.price * 0.95)));
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">
        {t.common.loading}
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-xl font-bold text-slate-900 dark:text-white">
          {t.home.noResults}
        </p>
        <Link
          href="/marketplace"
          className="inline-flex px-5 py-2.5 rounded-xl bg-brand-500 text-white font-bold"
        >
          {t.detail.backToListings}
        </Link>
      </div>
    );
  }

  const images = normalizeImages(listing.images);
  const paintSchema = normalizePaintSchema(listing.paintSchema);
  const isOwner = user?.id === listing.userId;
  const favorited = favoriteIds.includes(listing.id);
  const compared = isSelected(listing.id);
  const hasAcceptedOffer = Boolean(listing.offers && listing.offers.length > 0);

  const requireAuth = () => {
    if (!user) {
      router.push(`/login?redirect=/listings/${listing.id}`);
      return false;
    }
    return true;
  };

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const res = await fetch("/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        amount: Number(offerAmount),
        note: offerNote,
      }),
    });
    if (res.ok) {
      setOfferMsg(t.detail.offerSuccess);
      setOfferNote("");
      setTimeout(() => {
        setOfferOpen(false);
        setOfferMsg("");
      }, 1400);
    } else {
      const d = await res.json();
      setOfferMsg(d.error || t.common.error);
    }
  };

  const handleMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        receiverId: listing.userId,
        content: msgText,
      }),
    });
    if (res.ok) {
      setMsgStatus(t.detail.messageSuccess);
      setMsgText("");
      setTimeout(() => {
        setMsgOpen(false);
        setMsgStatus("");
      }, 1400);
    } else {
      const d = await res.json();
      setMsgStatus(d.error || t.common.error);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: listing.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportStatus(t.detail.reportSuccess);
      setReportDetails("");
      setTimeout(() => {
        setReportOpen(false);
        setReportStatus("");
      }, 1400);
    }
  };

  const fuelLabel =
    t.specs.fuel[listing.fuelType as keyof typeof t.specs.fuel] || listing.fuelType;
  const transLabel =
    t.specs.trans[listing.transmission as keyof typeof t.specs.trans] ||
    listing.transmission;
  const colorLabel =
    t.specs.colors[listing.color as keyof typeof t.specs.colors] || listing.color;

  const whatsappUrl = listing.user.phone
    ? `https://wa.me/${cleanPhoneForWhatsApp(listing.user.phone)}?text=${encodeURIComponent(
        `Merhaba, DEVİR üzerindeki "${listing.title}" ilanınız hakkında bilgi almak istiyorum.`
      )}`
    : "#";

  const specsCards = [
    { icon: Calendar, label: t.specs.year, value: String(listing.year) },
    { icon: Gauge, label: t.specs.km, value: `${formatNumber(listing.km, lang)} km` },
    { icon: Settings, label: t.specs.engineCc, value: `${listing.engineCc} cc` },
    { icon: Zap, label: t.specs.horsepower, value: `${listing.horsepower} HP` },
    { icon: Fuel, label: t.specs.fuelType, value: fuelLabel },
    { icon: Settings, label: t.specs.transmission, value: transLabel },
    { icon: Palette, label: t.specs.color, value: colorLabel },
    { icon: MapPin, label: t.specs.city, value: `${listing.city}, ${listing.district}` },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-brand-500"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.detail.backToListings}
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!requireAuth()) return;
              toggleFavorite(listing.id);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              favorited
                ? "bg-red-500 text-white border-red-500"
                : "border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 hover:border-red-500"
            }`}
          >
            <Heart className={`w-4 h-4 ${favorited ? "fill-current" : ""}`} />
            {favorited ? t.detail.removeFavorite : t.detail.addFavorite}
          </button>

          <button
            type="button"
            onClick={() => {
              const res = toggleCompare({
                id: listing.id,
                title: listing.title,
                brand: listing.brand,
                model: listing.model,
                price: listing.price,
                image: images[0] || "",
              });
              if (!res.ok) alert(t.compare.maxTwoAlert);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              compared
                ? "bg-brand-500 text-white border-brand-500"
                : "border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 hover:border-brand-500"
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            {compared ? t.home.comparedBtn : t.detail.compare}
          </button>

          {!isOwner && (
            <button
              type="button"
              onClick={() => {
                if (!requireAuth()) return;
                setReportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-slate-600 dark:text-slate-300 hover:border-red-500 hover:text-red-500"
            >
              <Flag className="w-4 h-4" />
              {t.detail.reportListing}
            </button>
          )}
        </div>
      </div>

      {/* Status Banners */}
      {listing.status === "PENDING" && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-sm font-bold flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          {t.detail.pendingBanner}
        </div>
      )}
      {listing.status === "REJECTED" && (
        <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-700 dark:text-red-300 text-sm font-bold">
          {t.detail.rejectedBanner} {listing.rejectionReason}
        </div>
      )}
      {listing.status === "SOLD" && (
        <div className="p-4 rounded-2xl bg-slate-500/15 border border-slate-500/40 text-slate-700 dark:text-slate-300 text-sm font-bold">
          {t.detail.soldBanner}
        </div>
      )}
      {hasAcceptedOffer && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-sm font-bold flex items-center gap-2.5">
          <Handshake className="w-5 h-5 shrink-0 text-amber-500" />
          {t.detail.offerAcceptedBanner}
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Gallery, Specs, Paint Map, Description */}
        <div className="lg:col-span-8 space-y-6">
          {/* Gallery */}
          <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-carbon-800 bg-carbon-950">
            <div className="relative aspect-[16/10] group">
              <img
                src={images[activeImage] || "/api/uploads/seed/yamaha-mt07.jpg"}
                alt={listing.title}
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full object-cover cursor-zoom-in"
              />
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute top-4 right-4 p-2.5 rounded-xl bg-black/60 text-white hover:bg-brand-500 transition-colors"
                aria-label="Zoom"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage((prev) => (prev - 1 + images.length) % images.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white hover:bg-brand-500"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImage((prev) => (prev + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white hover:bg-brand-500"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="p-3 flex gap-2.5 overflow-x-auto bg-carbon-900">
                {images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`w-24 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      activeImage === i
                        ? "border-brand-500 opacity-100"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Listing Video Player (when uploaded) */}
          {listing.videoUrl && (
            <div className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 sm:p-6 space-y-3">
              <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-brand-500" />
                {t.detail.listingVideo}
              </h2>
              <video
                src={listing.videoUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[460px] rounded-2xl bg-black border border-slate-800"
              />
            </div>
          )}

          {/* Technical Specs Cards */}
          <div className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {t.detail.technicalSpecs}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {specsCards.map((sp) => (
                <div
                  key={sp.label}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-carbon-850 border border-slate-100 dark:border-carbon-800 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <sp.icon className="w-3.5 h-3.5 text-brand-500" />
                    {sp.label}
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {sp.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Paint / Damage SVG Schema */}
          <PaintSchemaSVG
            brand={listing.brand}
            model={listing.model}
            color={listing.color}
            value={paintSchema}
          />

          {/* Description */}
          <div className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {t.detail.description}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {listing.description}
            </p>
          </div>
        </div>

        {/* Right Sticky Column: Price, Direct Offer, Seller & Contact */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 shadow-xl space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {hasAcceptedOffer && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-500 text-slate-950">
                  <Handshake className="w-3 h-3" />
                  {t.home.badgeOfferAccepted}
                </span>
              )}
              {listing.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-500 text-white">
                  <Sparkles className="w-3 h-3" />
                  {t.home.badgeFeatured}
                </span>
              )}
              {listing.isUrgent && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-600 text-white">
                  <Flame className="w-3 h-3" />
                  {t.home.badgeUrgent}
                </span>
              )}
            </div>

            <div>
              <p className="text-xs font-bold text-brand-500 uppercase tracking-wider">
                {listing.brand} {listing.model}
              </p>
              <h1 className="text-xl font-black text-slate-900 dark:text-white mt-1 leading-snug">
                {listing.title}
              </h1>
              <p className="text-3xl font-black text-brand-500 mt-3">
                {formatPrice(listing.price, lang)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.detail.publishedAt}: {formatDate(listing.createdAt, lang)}
              </p>
            </div>

            {isOwner ? (
              <div className="p-3.5 rounded-xl bg-brand-500/10 border border-brand-500/30 text-xs font-bold text-brand-600 dark:text-brand-400">
                {t.detail.ownListingNote}
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Make Offer CTA */}
                <button
                  type="button"
                  onClick={() => {
                    if (!requireAuth()) return;
                    setOfferOpen(true);
                  }}
                  className="w-full py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-500/30 transition-all"
                >
                  <Handshake className="w-4 h-4" />
                  {t.detail.makeOfferBtn}
                </button>

                {/* In-Site Message */}
                <button
                  type="button"
                  onClick={() => {
                    if (!requireAuth()) return;
                    setMsgOpen(true);
                  }}
                  className="w-full py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 font-bold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <Send className="w-4 h-4" />
                  {t.detail.sendMessageBtn}
                </button>

                {/* WhatsApp + Show Phone */}
                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t.detail.whatsappBtn}
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowPhone((p) => !p)}
                    className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-carbon-700 hover:border-brand-500 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-brand-500" />
                    {showPhone ? listing.user.phone : t.detail.showPhone}
                  </button>
                </div>
              </div>
            )}

            {/* Seller Card */}
            <div className="pt-5 border-t border-slate-200 dark:border-carbon-800 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                {t.detail.sellerInfo}
              </p>
              <Link
                href={`/sellers/${listing.user.id}`}
                className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-carbon-850 hover:border-brand-500 border border-transparent transition-colors"
              >
                {listing.user.avatarUrl ? (
                  <img
                    src={listing.user.avatarUrl}
                    alt={listing.user.fullName}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center">
                    <UserIcon className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white truncate">
                    {listing.user.fullName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {listing.user.city} • {t.detail.memberSince}{" "}
                    {formatDate(listing.user.createdAt, lang)}
                  </p>
                  <p className="text-xs font-bold text-brand-500 mt-0.5">
                    {t.detail.viewSellerProfile} →
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 p-3 rounded-full bg-white/10 text-white hover:bg-brand-500"
          >
            <X className="w-6 h-6" />
          </button>
          {images.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setActiveImage((prev) => (prev - 1 + images.length) % images.length)
              }
              className="absolute left-5 p-3 rounded-full bg-white/10 text-white hover:bg-brand-500"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          <img
            src={images[activeImage]}
            alt={listing.title}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-2xl"
          />
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => setActiveImage((prev) => (prev + 1) % images.length)}
              className="absolute right-5 p-3 rounded-full bg-white/10 text-white hover:bg-brand-500"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}

      {/* Make Offer Modal */}
      {offerOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {t.detail.offerModalTitle}
              </h3>
              <button type="button" onClick={() => setOfferOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {t.detail.offerListingPrice}:{" "}
              <strong className="text-slate-900 dark:text-white">
                {formatPrice(listing.price, lang)}
              </strong>
            </p>
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {t.detail.offerQuickDiscount}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOfferAmount(String(Math.round(listing.price * 0.95)))}
                  className="py-2 rounded-xl border border-brand-500/40 bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-extrabold hover:bg-brand-500 hover:text-white transition-colors"
                >
                  -5% ({formatPrice(Math.round(listing.price * 0.95), lang)})
                </button>
                <button
                  type="button"
                  onClick={() => setOfferAmount(String(Math.round(listing.price * 0.9)))}
                  className="py-2 rounded-xl border border-brand-500/40 bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-extrabold hover:bg-brand-500 hover:text-white transition-colors"
                >
                  -10% ({formatPrice(Math.round(listing.price * 0.9), lang)})
                </button>
              </div>
            </div>
            <form onSubmit={handleOfferSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t.detail.offerAmountLabel}
                </label>
                <input
                  type="number"
                  required
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t.detail.offerNoteLabel}
                </label>
                <textarea
                  rows={3}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder={t.detail.offerNotePlaceholder}
                  className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
                />
              </div>
              {offerMsg && (
                <p className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {offerMsg}
                </p>
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm"
              >
                {t.detail.offerSubmit}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {msgOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {t.detail.messageModalTitle}
              </h3>
              <button type="button" onClick={() => setMsgOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMessageSubmit} className="space-y-3">
              <textarea
                rows={4}
                required
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={t.detail.messagePlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
              {msgStatus && (
                <p className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {msgStatus}
                </p>
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm"
              >
                {t.detail.messageSubmit}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {t.detail.reportModalTitle}
              </h3>
              <button type="button" onClick={() => setReportOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t.detail.reportReasonLabel}
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {t.detail.reportReasons[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  {t.detail.reportDetailsLabel}
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder={t.detail.reportDetailsPlaceholder}
                  className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
                />
              </div>
              {reportStatus && (
                <p className="text-xs font-bold text-emerald-500">{reportStatus}</p>
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm"
              >
                {t.detail.reportSubmit}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
