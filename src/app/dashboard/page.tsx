"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bike,
  Heart,
  MessageSquare,
  Handshake,
  Settings,
  PlusCircle,
  Edit3,
  Trash2,
  CheckCircle2,
  Flame,
  Sparkles,
  Send,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { ListingCard } from "@/components/listings/ListingCard";
import type { ListingItem } from "@/types";
import { formatDateTime, formatPrice, normalizeImages } from "@/lib/utils";
import { RIDING_STATUSES, RIDING_STYLES, TURKEY_CITIES } from "@/lib/constants";

type DashTab = "listings" | "favorites" | "messages" | "offers" | "profile";

interface OfferRecord {
  id: string;
  listingId: string;
  amount: number;
  counterAmount: number | null;
  note: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COUNTERED";
  createdAt: string;
  listing: { id: string; title: string; price: number; images: unknown };
  buyer?: { id: string; fullName: string; phone: string; city: string };
  seller?: { id: string; fullName: string; phone: string; city: string };
}

interface MessageRecord {
  id: string;
  listingId: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
  listing: { id: string; title: string; price: number; images: unknown };
  sender: { id: string; fullName: string; avatarUrl: string | null };
  receiver: { id: string; fullName: string; avatarUrl: string | null };
}

function DashboardContent() {
  const { user, loading: authLoading, refreshAuth } = useAuth();
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const createdBanner = searchParams.get("created") === "1";

  const [tab, setTab] = useState<DashTab>("listings");
  const [myListings, setMyListings] = useState<ListingItem[]>([]);
  const [favorites, setFavorites] = useState<ListingItem[]>([]);
  const [incomingOffers, setIncomingOffers] = useState<OfferRecord[]>([]);
  const [outgoingOffers, setOutgoingOffers] = useState<OfferRecord[]>([]);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [activeConvKey, setActiveConvKey] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [counterDrafts, setCounterDrafts] = useState<Record<string, string>>({});

  // Profile form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("İstanbul");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [bikeInfo, setBikeInfo] = useState("");
  const [ridingStyle, setRidingStyle] = useState("");
  const [ridingStatus, setRidingStatus] = useState("available");
  const [locationLabel, setLocationLabel] = useState("");
  const [isLocationVisible, setIsLocationVisible] = useState(true);
  const [prefLang, setPrefLang] = useState<"tr" | "en">("tr");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileMsg, setProfileMsg] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?redirect=/dashboard");
    } else if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
      setCity(user.city);
      setAvatarUrl(user.avatarUrl || "");
      setBio(user.bio || "");
      setBikeInfo(user.bikeInfo || "");
      setRidingStyle(user.ridingStyle || "");
      setRidingStatus(user.ridingStatus || "available");
      setLocationLabel(user.locationLabel || "");
      setIsLocationVisible(user.isLocationVisible ?? true);
      setPrefLang(user.preferredLang);
    }
  }, [authLoading, user, router]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const [listRes, favRes, offRes, msgRes] = await Promise.all([
      fetch("/api/listings?mine=true", { cache: "no-store" }),
      fetch("/api/favorites", { cache: "no-store" }),
      fetch("/api/offers", { cache: "no-store" }),
      fetch("/api/messages", { cache: "no-store" }),
    ]);
    if (listRes.ok) setMyListings((await listRes.json()).listings || []);
    if (favRes.ok) setFavorites((await favRes.json()).listings || []);
    if (offRes.ok) {
      const o = await offRes.json();
      setIncomingOffers(o.incoming || []);
      setOutgoingOffers(o.outgoing || []);
    }
    if (msgRes.ok) setMessages((await msgRes.json()).messages || []);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Group messages by listingId + otherUserId
  const conversations = useMemo(() => {
    if (!user) return [];
    const map = new Map<
      string,
      {
        key: string;
        listing: MessageRecord["listing"];
        otherUser: { id: string; fullName: string; avatarUrl: string | null };
        items: MessageRecord[];
      }
    >();
    for (const m of messages) {
      const other = m.senderId === user.id ? m.receiver : m.sender;
      const key = `${m.listingId}__${other.id}`;
      if (!map.has(key)) {
        map.set(key, { key, listing: m.listing, otherUser: other, items: [] });
      }
      map.get(key)!.items.push(m);
    }
    return Array.from(map.values());
  }, [messages, user]);

  useEffect(() => {
    if (conversations.length > 0 && !activeConvKey) {
      setActiveConvKey(conversations[0].key);
    }
  }, [conversations, activeConvKey]);

  const activeConv = conversations.find((c) => c.key === activeConvKey) || null;

  const handleListingAction = async (
    listingId: string,
    payload: Record<string, unknown>
  ) => {
    await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    loadData();
  };

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm(t.dashboard.actions.confirmDelete)) return;
    await fetch(`/api/listings/${listingId}`, { method: "DELETE" });
    loadData();
  };

  const handleOfferAction = async (
    offerId: string,
    action: "ACCEPTED" | "REJECTED" | "COUNTERED"
  ) => {
    const counterAmount =
      action === "COUNTERED" ? Number(counterDrafts[offerId] || 0) : undefined;
    if (action === "COUNTERED" && (!counterAmount || counterAmount <= 0)) return;
    await fetch(`/api/offers/${offerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, counterAmount }),
    });
    loadData();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !replyText.trim()) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: activeConv.listing.id,
        receiverId: activeConv.otherUser.id,
        content: replyText.trim(),
      }),
    });
    if (res.ok) {
      setReplyText("");
      loadData();
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const data = await res.json();
      if (data.urls?.[0]) setAvatarUrl(data.urls[0]);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        phone,
        city,
        avatarUrl,
        bio,
        bikeInfo,
        ridingStyle,
        ridingStatus,
        locationLabel,
        isLocationVisible,
        preferredLang: prefLang,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setLang(prefLang, false);
      await refreshAuth();
      setCurrentPassword("");
      setNewPassword("");
      setProfileMsg(t.dashboard.profileSaved);
    } else {
      setProfileMsg(data.error || t.common.error);
    }
  };

  if (authLoading || !user) {
    return <div className="p-12 text-center text-slate-500">{t.common.loading}</div>;
  }

  const tabs: { key: DashTab; label: string; icon: React.ElementType; count?: number }[] = [
    { key: "listings", label: t.dashboard.tabs.listings, icon: Bike, count: myListings.length },
    { key: "favorites", label: t.dashboard.tabs.favorites, icon: Heart, count: favorites.length },
    { key: "messages", label: t.dashboard.tabs.messages, icon: MessageSquare, count: conversations.length },
    {
      key: "offers",
      label: t.dashboard.tabs.offers,
      icon: Handshake,
      count: incomingOffers.length + outgoingOffers.length,
    },
    { key: "profile", label: t.dashboard.tabs.profile, icon: Settings },
  ];

  const statusColor: Record<string, string> = {
    APPROVED: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    PENDING: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    REJECTED: "bg-red-500/15 text-red-600 dark:text-red-400",
    SOLD: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {user.fullName} • {user.email}
          </p>
        </div>
        <Link
          href="/listings/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-lg shadow-brand-500/25"
        >
          <PlusCircle className="w-4 h-4" />
          {t.nav.postListing}
        </Link>
      </div>

      {createdBanner && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {t.wizard.successCreated}
        </div>
      )}

      {/* Tab Bar */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tb) => (
          <button
            key={tb.key}
            type="button"
            onClick={() => setTab(tb.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap border transition-all ${
              tab === tb.key
                ? "bg-brand-500 text-white border-brand-500 shadow-md shadow-brand-500/20"
                : "bg-white dark:bg-carbon-900 border-slate-200 dark:border-carbon-800 text-slate-700 dark:text-slate-300 hover:border-brand-500/50"
            }`}
          >
            <tb.icon className="w-4 h-4" />
            {tb.label}
            {tb.count !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-black ${
                  tab === tb.key
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tb.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: MY LISTINGS */}
      {tab === "listings" && (
        <div className="space-y-4">
          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-12 text-center text-slate-500">
              {t.dashboard.noListings}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myListings.map((item) => {
                const cover = normalizeImages(item.images)[0] || "";
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 flex flex-col sm:flex-row gap-4"
                  >
                    <Link
                      href={`/listings/${item.id}`}
                      className="w-full sm:w-40 h-32 rounded-xl overflow-hidden bg-carbon-950 shrink-0"
                    >
                      <img src={cover} alt={item.title} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                              statusColor[item.status]
                            }`}
                          >
                            {t.dashboard.status[item.status]}
                          </span>
                          <span className="text-sm font-black text-brand-500">
                            {formatPrice(item.price, lang)}
                          </span>
                        </div>
                        <Link
                          href={`/listings/${item.id}`}
                          className="font-bold text-sm text-slate-900 dark:text-white hover:text-brand-500 line-clamp-2"
                        >
                          {item.title}
                        </Link>
                        {item.status === "REJECTED" && item.rejectionReason && (
                          <p className="text-xs text-red-500 mt-1">
                            {t.detail.rejectedBanner} {item.rejectionReason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-2">
                        <Link
                          href={`/listings/${item.id}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-carbon-800 text-xs font-bold hover:text-brand-500"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {t.dashboard.actions.edit}
                        </Link>
                        {item.status === "APPROVED" && (
                          <button
                            type="button"
                            onClick={() => handleListingAction(item.id, { status: "SOLD" })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t.dashboard.actions.markSold}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleListingAction(item.id, { isUrgent: !item.isUrgent })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                            item.isUrgent
                              ? "bg-red-600 text-white"
                              : "bg-slate-100 dark:bg-carbon-800 text-slate-500"
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          {t.dashboard.actions.toggleUrgent}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleListingAction(item.id, { isFeatured: !item.isFeatured })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                            item.isFeatured
                              ? "bg-brand-500 text-white"
                              : "bg-slate-100 dark:bg-carbon-800 text-slate-500"
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {t.dashboard.actions.toggleFeatured}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-500 text-xs font-bold hover:bg-red-500 hover:text-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {t.dashboard.actions.delete}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FAVORITES */}
      {tab === "favorites" && (
        <div>
          {favorites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-12 text-center text-slate-500">
              {t.dashboard.noFavorites}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MESSAGES */}
      {tab === "messages" && (
        <div>
          {conversations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-12 text-center text-slate-500">
              {t.dashboard.noMessages}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-4 space-y-2">
                {conversations.map((conv) => (
                  <button
                    key={conv.key}
                    type="button"
                    onClick={() => setActiveConvKey(conv.key)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                      activeConvKey === conv.key
                        ? "border-brand-500 bg-brand-500/10"
                        : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900"
                    }`}
                  >
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {conv.otherUser.fullName}
                    </p>
                    <p className="text-xs font-semibold text-brand-500 truncate">
                      {conv.listing.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-1">
                      {conv.items[conv.items.length - 1]?.content}
                    </p>
                  </button>
                ))}
              </div>

              <div className="md:col-span-8 rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 flex flex-col h-[460px]">
                {activeConv && (
                  <>
                    <div className="p-4 border-b border-slate-200 dark:border-carbon-800 flex items-center justify-between">
                      <div>
                        <p className="font-black text-slate-900 dark:text-white">
                          {activeConv.otherUser.fullName}
                        </p>
                        <Link
                          href={`/listings/${activeConv.listing.id}`}
                          className="text-xs font-bold text-brand-500 hover:underline"
                        >
                          {activeConv.listing.title}
                        </Link>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {activeConv.items.map((m) => {
                        const mine = m.senderId === user.id;
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                          >
                            <div
                              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                                mine
                                  ? "bg-brand-500 text-white rounded-br-sm"
                                  : "bg-slate-100 dark:bg-carbon-800 text-slate-900 dark:text-white rounded-bl-sm"
                              }`}
                            >
                              {m.content}
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1">
                              {formatDateTime(m.createdAt, lang)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={handleSendReply}
                      className="p-3 border-t border-slate-200 dark:border-carbon-800 flex gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={t.dashboard.replyPlaceholder}
                        className="flex-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm inline-flex items-center gap-1.5"
                      >
                        <Send className="w-4 h-4" />
                        {t.dashboard.send}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: OFFERS */}
      {tab === "offers" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Incoming Offers */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {t.dashboard.incomingOffers} ({incomingOffers.length})
            </h2>
            {incomingOffers.length === 0 ? (
              <p className="text-sm text-slate-500">{t.dashboard.noOffers}</p>
            ) : (
              incomingOffers.map((off) => (
                <div
                  key={off.id}
                  className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/listings/${off.listing.id}`}
                        className="font-bold text-sm hover:text-brand-500"
                      >
                        {off.listing.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {off.buyer?.fullName} • {off.buyer?.city}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-500/15 text-brand-500">
                      {t.dashboard.offerStatus[off.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="font-black text-brand-500">
                      {formatPrice(off.amount, lang)}
                    </span>
                    <span className="text-xs text-slate-400 line-through">
                      {formatPrice(off.listing.price, lang)}
                    </span>
                    {off.counterAmount && (
                      <span className="text-xs font-bold text-emerald-500">
                        → {formatPrice(off.counterAmount, lang)}
                      </span>
                    )}
                  </div>
                  {off.note && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-carbon-850 p-2.5 rounded-xl">
                      {off.note}
                    </p>
                  )}
                  {off.status === "PENDING" && (
                    <div className="space-y-2 pt-1">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleOfferAction(off.id, "ACCEPTED")}
                          className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          {t.dashboard.acceptOffer}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOfferAction(off.id, "REJECTED")}
                          className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                        >
                          {t.dashboard.rejectOffer}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder={t.dashboard.counterPlaceholder}
                          value={counterDrafts[off.id] || ""}
                          onChange={(e) =>
                            setCounterDrafts((p) => ({ ...p, [off.id]: e.target.value }))
                          }
                          className="flex-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleOfferAction(off.id, "COUNTERED")}
                          className="px-3.5 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
                        >
                          {t.dashboard.counterOffer}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Outgoing Offers */}
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {t.dashboard.outgoingOffers} ({outgoingOffers.length})
            </h2>
            {outgoingOffers.length === 0 ? (
              <p className="text-sm text-slate-500">{t.dashboard.noOffers}</p>
            ) : (
              outgoingOffers.map((off) => (
                <div
                  key={off.id}
                  className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/listings/${off.listing.id}`}
                      className="font-bold text-sm hover:text-brand-500"
                    >
                      {off.listing.title}
                    </Link>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-500/15 text-brand-500">
                      {t.dashboard.offerStatus[off.status]}
                    </span>
                  </div>
                  <p className="text-sm font-black text-brand-500">
                    {formatPrice(off.amount, lang)}
                    {off.counterAmount && (
                      <span className="ml-2 text-emerald-500">
                        ({t.dashboard.counterOffer}: {formatPrice(off.counterAmount, lang)})
                      </span>
                    )}
                  </p>
                  {off.note && <p className="text-xs text-slate-500">{off.note}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: PROFILE SETTINGS */}
      {tab === "profile" && (
        <form
          onSubmit={handleProfileSave}
          className="max-w-2xl rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 space-y-5"
        >
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {t.dashboard.profileTitle}
          </h2>

          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-16 h-16 rounded-full object-cover border-2 border-brand-500"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center">
                <UserIcon className="w-7 h-7" />
              </div>
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-carbon-700 text-xs font-bold cursor-pointer hover:border-brand-500">
              <Upload className="w-4 h-4 text-brand-500" />
              {t.dashboard.uploadAvatar}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.auth.fullName}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.auth.phone}</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.auth.city}</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              >
                {Object.keys(TURKEY_CITIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">
                {t.dashboard.preferredLangLabel}
              </label>
              <select
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as "tr" | "en")}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              >
                <option value="tr">Türkçe (TR)</option>
                <option value="en">English (EN)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.social.myBike}</label>
              <input
                type="text"
                value={bikeInfo}
                onChange={(e) => setBikeInfo(e.target.value)}
                placeholder={t.social.bikeInfoPlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.social.ridingStyle}</label>
              <select
                value={ridingStyle}
                onChange={(e) => setRidingStyle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              >
                <option value="">—</option>
                {RIDING_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.map.statusLabel}</label>
              <select
                value={ridingStatus}
                onChange={(e) => setRidingStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              >
                {RIDING_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.social.statuses[st]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.map.locationLabel}</label>
              <input
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder={t.map.locationLabelPlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold">{t.social.bioLabel}</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t.social.bioPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 cursor-pointer">
            <input
              type="checkbox"
              checked={isLocationVisible}
              onChange={(e) => setIsLocationVisible(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {t.map.visibilityOn}
            </span>
          </label>

          <div className="pt-4 border-t border-slate-200 dark:border-carbon-800 space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              {t.dashboard.passwordSection}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="password"
                placeholder={t.dashboard.currentPassword}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                placeholder={t.dashboard.newPassword}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {profileMsg && (
            <p className="text-sm font-bold text-emerald-500">{profileMsg}</p>
          )}

          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm"
          >
            {t.dashboard.saveProfile}
          </button>
        </form>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
