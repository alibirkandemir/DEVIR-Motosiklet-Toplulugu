"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Bike,
  Clock,
  Flag,
  Handshake,
  CheckCircle2,
  XCircle,
  Trash2,
  Ban,
  Flame,
  Sparkles,
  Search,
  Eye,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { PaintSchemaSVG } from "@/components/paint/PaintSchemaSVG";
import { formatDate, formatPrice, normalizeImages, normalizePaintSchema } from "@/lib/utils";

type AdminTab = "pending" | "all" | "reports" | "users";

interface AdminListing {
  id: string;
  category: "MOTORCYCLE";
  brand: string;
  model: string;
  title: string;
  description: string;
  price: number;
  year: number;
  km: number;
  city: string;
  district: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SOLD";
  rejectionReason: string | null;
  isUrgent: boolean;
  isFeatured: boolean;
  paintSchema: unknown;
  images: unknown;
  createdAt: string;
  user: { id: string; fullName: string; email: string; phone: string; city: string };
}

interface AdminReport {
  id: string;
  reason: string;
  details: string | null;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  createdAt: string;
  listing: { id: string; title: string; brand: string; model: string; status: string; price: number };
  reporter: { id: string; fullName: string; email: string };
}

interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  role: "USER" | "ADMIN";
  isBanned: boolean;
  createdAt: string;
  _count: { listings: number };
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, lang } = useI18n();

  const [tab, setTab] = useState<AdminTab>("pending");
  const [stats, setStats] = useState({
    totalUsers: 0,
    approvedListings: 0,
    pendingListings: 0,
    openReports: 0,
    totalOffers: 0,
  });
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Modals
  const [inspectListing, setInspectListing] = useState<AdminListing | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminListing | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== "ADMIN") return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setListings(data.listings || []);
        setReports(data.reports || []);
        setUsers(data.users || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const pendingListings = useMemo(
    () => listings.filter((l) => l.status === "PENDING"),
    [listings]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const updateListing = async (id: string, payload: Record<string, unknown>) => {
    await fetch(`/api/admin/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    loadOverview();
  };

  const deleteListing = async (id: string) => {
    await fetch(`/api/admin/listings/${id}`, { method: "DELETE" });
    loadOverview();
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    await updateListing(rejectTarget.id, {
      status: "REJECTED",
      rejectionReason: rejectReason.trim() || "Admin tarafından reddedildi.",
    });
    setRejectTarget(null);
    setRejectReason("");
  };

  const handleReportAction = async (id: string, action: "RESOLVE_REMOVE" | "DISMISS") => {
    await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    loadOverview();
  };

  const handleBanToggle = async (u: AdminUser) => {
    await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBanned: !u.isBanned }),
    });
    loadOverview();
  };

  const handleDeleteUser = async (u: AdminUser) => {
    if (!confirm(`${u.fullName} silinsin mi?`)) return;
    await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    loadOverview();
  };

  if (authLoading) {
    return <div className="p-12 text-center text-slate-500">{t.common.loading}</div>;
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="w-12 h-12 text-red-500 mx-auto" />
        <h1 className="text-2xl font-black">{t.admin.accessDenied}</h1>
        <Link
          href="/login?redirect=/admin"
          className="inline-flex px-6 py-3 rounded-xl bg-brand-500 text-white font-bold"
        >
          {t.nav.login}
        </Link>
      </div>
    );
  }

  const statCards = [
    { label: t.admin.stats.totalUsers, value: stats.totalUsers, icon: Users, color: "text-blue-500" },
    { label: t.admin.stats.approvedListings, value: stats.approvedListings, icon: Bike, color: "text-emerald-500" },
    { label: t.admin.stats.pendingListings, value: stats.pendingListings, icon: Clock, color: "text-amber-500" },
    { label: t.admin.stats.openReports, value: stats.openReports, icon: Flag, color: "text-red-500" },
    { label: t.admin.stats.totalOffers, value: stats.totalOffers, icon: Handshake, color: "text-brand-500" },
  ];

  const renderListingCard = (item: AdminListing) => {
    const imgs = normalizeImages(item.images);
    return (
      <div
        key={item.id}
        className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 flex flex-col lg:flex-row gap-5"
      >
        <img
          src={imgs[0] || "/api/uploads/seed/yamaha-mt07.jpg"}
          alt={item.title}
          className="w-full lg:w-52 h-36 rounded-xl object-cover bg-carbon-950 shrink-0"
        />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-brand-500/15 text-brand-500">
              {t.dashboard.status[item.status]}
            </span>
            <span className="text-xs font-bold text-slate-500">
              {item.brand} {item.model} • {item.year} • {item.city}/{item.district}
            </span>
            <span className="text-sm font-black text-brand-500 ml-auto">
              {formatPrice(item.price, lang)}
            </span>
          </div>

          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
            {item.description}
          </p>
          <p className="text-xs font-semibold text-slate-500">
            {item.user.fullName} ({item.user.email}) • {formatDate(item.createdAt, lang)}
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInspectListing(item)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-carbon-800 text-xs font-bold hover:text-brand-500"
            >
              <Eye className="w-3.5 h-3.5" />
              {t.admin.inspectPaint}
            </button>

            {item.status !== "APPROVED" && (
              <button
                type="button"
                onClick={() => updateListing(item.id, { status: "APPROVED" })}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t.admin.approve}
              </button>
            )}

            {item.status !== "REJECTED" && (
              <button
                type="button"
                onClick={() => setRejectTarget(item)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                <XCircle className="w-3.5 h-3.5" />
                {t.admin.reject}
              </button>
            )}

            <button
              type="button"
              onClick={() => updateListing(item.id, { isUrgent: !item.isUrgent })}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                item.isUrgent ? "bg-red-600 text-white" : "bg-slate-100 dark:bg-carbon-800 text-slate-500"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              {t.dashboard.actions.toggleUrgent}
            </button>

            <button
              type="button"
              onClick={() => updateListing(item.id, { isFeatured: !item.isFeatured })}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                item.isFeatured ? "bg-brand-500 text-white" : "bg-slate-100 dark:bg-carbon-800 text-slate-500"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t.dashboard.actions.toggleFeatured}
            </button>

            <button
              type="button"
              onClick={() => deleteListing(item.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-600 hover:text-white text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.admin.removeListing}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
          <ShieldCheck className="w-8 h-8 text-brand-500" />
          {t.admin.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.admin.subtitle}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((sc) => (
          <div
            key={sc.label}
            className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 space-y-2"
          >
            <sc.icon className={`w-6 h-6 ${sc.color}`} />
            <div className="text-3xl font-black text-slate-900 dark:text-white">
              {sc.value}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {sc.label}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: "pending" as AdminTab, label: `${t.admin.tabs.pending} (${pendingListings.length})` },
          { key: "all" as AdminTab, label: `${t.admin.tabs.allListings} (${listings.length})` },
          { key: "reports" as AdminTab, label: `${t.admin.tabs.reports} (${reports.length})` },
          { key: "users" as AdminTab, label: `${t.admin.tabs.users} (${users.length})` },
        ].map((tb) => (
          <button
            key={tb.key}
            type="button"
            onClick={() => setTab(tb.key)}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap border transition-all ${
              tab === tb.key
                ? "bg-brand-500 text-white border-brand-500"
                : "bg-white dark:bg-carbon-900 border-slate-200 dark:border-carbon-800 hover:border-brand-500/50"
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-500">{t.common.loading}</div>
      ) : (
        <>
          {tab === "pending" && (
            <div className="space-y-4">
              {pendingListings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-10 text-center text-slate-500">
                  {t.admin.noPending}
                </div>
              ) : (
                pendingListings.map(renderListingCard)
              )}
            </div>
          )}

          {tab === "all" && (
            <div className="space-y-4">{listings.map(renderListingCard)}</div>
          )}

          {tab === "reports" && (
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-carbon-700 p-10 text-center text-slate-500">
                  {t.admin.noReports}
                </div>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-500/15 text-red-500">
                          {t.admin.reportStatus[rep.status]}
                        </span>
                        <span className="text-xs font-bold text-brand-500">
                          {t.detail.reportReasons[
                            rep.reason as keyof typeof t.detail.reportReasons
                          ] || rep.reason}
                        </span>
                      </div>
                      <Link
                        href={`/listings/${rep.listing.id}`}
                        className="font-black text-slate-900 dark:text-white hover:text-brand-500 block"
                      >
                        {rep.listing.title}
                      </Link>
                      {rep.details && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">{rep.details}</p>
                      )}
                      <p className="text-xs text-slate-500">
                        {rep.reporter.fullName} ({rep.reporter.email}) •{" "}
                        {formatDate(rep.createdAt, lang)}
                      </p>
                    </div>

                    {rep.status === "OPEN" && (
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReportAction(rep.id, "RESOLVE_REMOVE")}
                          className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                        >
                          {t.admin.resolveReport}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReportAction(rep.id, "DISMISS")}
                          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-carbon-700 text-xs font-bold hover:border-brand-500"
                        >
                          {t.admin.dismissReport}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "users" && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={t.admin.searchUsers}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredUsers.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-black text-slate-900 dark:text-white truncate">
                          {u.fullName}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.isBanned
                              ? "bg-red-500/15 text-red-500"
                              : "bg-emerald-500/15 text-emerald-500"
                          }`}
                        >
                          {u.isBanned ? t.admin.bannedBadge : t.admin.activeBadge}
                        </span>
                        {u.role === "ADMIN" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-500/15 text-brand-500">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {u.city} • {u._count.listings} {t.admin.listingsCount}
                      </p>
                    </div>

                    {u.role !== "ADMIN" && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleBanToggle(u)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 text-xs font-bold hover:border-amber-500 hover:text-amber-500"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {u.isBanned ? t.admin.unbanUser : t.admin.banUser}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="p-2 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-600 hover:text-white"
                          title={t.admin.deleteUser}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Paint Schema Inspection Modal */}
      {inspectListing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 p-6 space-y-4 my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">{inspectListing.title}</h3>
              <button type="button" onClick={() => setInspectListing(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <PaintSchemaSVG
              brand={inspectListing.brand}
              model={inspectListing.model}
              value={normalizePaintSchema(inspectListing.paintSchema)}
            />
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">{t.admin.reject}</h3>
              <button type="button" onClick={() => setRejectTarget(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmReject} className="space-y-3">
              <label className="block text-xs font-bold">
                {t.admin.rejectReasonPrompt}
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t.admin.rejectReasonPlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm"
              >
                {t.admin.confirmReject}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
