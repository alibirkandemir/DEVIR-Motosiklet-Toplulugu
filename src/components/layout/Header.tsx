"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sun,
  Moon,
  PlusCircle,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ArrowLeftRight,
  Bike,
  MapPin,
  Flame,
  Search,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/contexts/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCompare } from "@/contexts/CompareContext";
import { EmergencyButton } from "@/components/social/EmergencyButton";

export function DevirLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" className="fill-brand-500" />
      <path
        d="M9.5 24.5A10.5 10.5 0 1 1 26.5 24.5"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M18 19L24.5 12.5"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="18" cy="19" r="2.5" fill="white" />
    </svg>
  );
}

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useI18n();
  const { user, logout } = useAuth();
  const { items: compareItems } = useCompare();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-carbon-800 bg-white/85 dark:bg-carbon-950/85 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-3 xl:gap-5 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <DevirLogo className="h-9 w-9 transition-transform group-hover:scale-105 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                {t.brand.name}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-500 hidden sm:block whitespace-nowrap">
                {t.nav.individualOnly}
              </span>
            </div>
          </Link>

          <nav className="hidden xl:flex items-center gap-1">
            <Link
              href="/"
              className={`px-2.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                pathname === "/"
                  ? "bg-brand-500/10 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
              }`}
            >
              <Flame className="w-4 h-4 text-brand-500 shrink-0" />
              {t.nav.feed}
            </Link>
            <Link
              href="/map"
              className={`px-2.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                pathname === "/map"
                  ? "bg-brand-500/10 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
              }`}
            >
              <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
              {t.nav.riderMap}
            </Link>
            <Link
              href="/search"
              className={`px-2.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                pathname === "/search"
                  ? "bg-brand-500/10 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
              }`}
            >
              <Search className="w-4 h-4 text-brand-500 shrink-0" />
              {t.nav.searchRiders}
            </Link>
            <Link
              href="/marketplace"
              className={`px-2.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                pathname === "/marketplace" || pathname.startsWith("/listings")
                  ? "bg-brand-500/10 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
              }`}
            >
              <Bike className="w-4 h-4 text-brand-500 shrink-0" />
              {t.nav.marketplace}
            </Link>
            <Link
              href="/compare"
              className={`px-2.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                pathname === "/compare"
                  ? "bg-brand-500/10 text-brand-600 dark:text-brand-400"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-carbon-800"
              }`}
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              {t.nav.compare}
              {compareItems.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-brand-500 text-white">
                  {compareItems.length}
                </span>
              )}
            </Link>
          </nav>
        </div>

        {/* Right: TR|EN, Theme, CTA, Auth */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* TR | EN Language Switcher */}
          <div
            className="flex items-center rounded-lg border border-slate-200 dark:border-carbon-700 bg-slate-100 dark:bg-carbon-900 p-0.5"
            role="group"
            aria-label="Language Switcher"
          >
            <button
              type="button"
              onClick={() => setLang("tr", Boolean(user))}
              className={`px-2 py-1 text-xs font-bold rounded-md transition-colors ${
                lang === "tr"
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              TR
            </button>
            <button
              type="button"
              onClick={() => setLang("en", Boolean(user))}
              className={`px-2 py-1 text-xs font-bold rounded-md transition-colors ${
                lang === "en"
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              EN
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t.nav.lightMode : t.nav.darkMode}
            title={theme === "dark" ? t.nav.lightMode : t.nav.darkMode}
            className="p-2 rounded-lg border border-slate-200 dark:border-carbon-700 bg-slate-100 dark:bg-carbon-900 text-slate-700 dark:text-slate-200 hover:border-brand-500/60 transition-colors"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* Emergency SOS Button */}
          <EmergencyButton compact />

          {/* Post Listing CTA */}
          <Link
            href={user ? "/listings/new" : "/login?redirect=/listings/new"}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-[13px] font-semibold whitespace-nowrap shrink-0 shadow-sm shadow-brand-500/25 transition-all"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            {t.nav.postListing}
          </Link>

          {/* Auth Controls (Desktop) */}
          <div className="hidden md:flex items-center gap-1.5 shrink-0">
            {user ? (
              <>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                      pathname.startsWith("/admin")
                        ? "border-brand-500 bg-brand-500/15 text-brand-500"
                        : "border-slate-200 dark:border-carbon-700 text-slate-700 dark:text-slate-200 hover:border-brand-500"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 text-brand-500 shrink-0" />
                    {t.nav.admin}
                  </Link>
                )}
                <Link
                  href={`/sellers/${user.id}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                    pathname === `/sellers/${user.id}`
                      ? "border-brand-500 bg-brand-500/15 text-brand-500"
                      : "border-slate-200 dark:border-carbon-700 text-slate-700 dark:text-slate-200 hover:border-brand-500"
                  }`}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <User className="w-4 h-4 shrink-0" />
                  )}
                  <span className="max-w-[90px] truncate">{user.fullName.split(" ")[0]}</span>
                </Link>
                <Link
                  href="/dashboard"
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                    pathname.startsWith("/dashboard")
                      ? "border-brand-500 bg-brand-500/15 text-brand-500"
                      : "border-slate-200 dark:border-carbon-700 text-slate-600 dark:text-slate-300 hover:border-brand-500"
                  }`}
                >
                  {t.nav.dashboard}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.nav.logout}
                  className="p-2 rounded-lg text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-carbon-800 transition-colors"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  className="px-3 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 border border-slate-300 dark:border-carbon-700 text-slate-800 dark:text-white hover:border-brand-500 transition-colors"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="xl:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-carbon-800 shrink-0"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 px-4 py-4 space-y-2">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-carbon-800"
          >
            {t.nav.feed}
          </Link>
          <Link
            href="/map"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-carbon-800"
          >
            {t.nav.riderMap}
          </Link>
          <Link
            href="/search"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-carbon-800"
          >
            {t.nav.searchRiders}
          </Link>
          <Link
            href="/marketplace"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-carbon-800"
          >
            {t.nav.marketplace}
          </Link>
          <Link
            href="/compare"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-carbon-800"
          >
            {t.nav.compare} ({compareItems.length}/2)
          </Link>
          <Link
            href={user ? "/listings/new" : "/login?redirect=/listings/new"}
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold bg-brand-500 text-white text-center"
          >
            {t.nav.postListing}
          </Link>
          <div className="pt-2 border-t border-slate-200 dark:border-carbon-800 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={`/sellers/${user.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold bg-slate-100 dark:bg-carbon-800 text-slate-900 dark:text-white"
                >
                  {t.nav.myProfile} ({user.fullName})
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold bg-slate-100 dark:bg-carbon-800 text-slate-900 dark:text-white"
                >
                  {t.nav.dashboard}
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-semibold bg-brand-500/15 text-brand-500"
                  >
                    {t.nav.admin}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-left text-red-500 hover:bg-red-500/10"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-center border border-slate-300 dark:border-carbon-700"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-semibold text-center bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
