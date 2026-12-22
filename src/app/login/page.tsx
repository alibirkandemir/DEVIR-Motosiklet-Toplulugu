"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, ShieldCheck, User, AlertCircle } from "lucide-react";
import { useI18n } from "@/contexts/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { DevirLogo } from "@/components/layout/Header";

function LoginForm() {
  const { t } = useI18n();
  const { refreshAuth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "banned") setError(t.auth.bannedError);
        else setError(t.auth.invalidCredentials);
        return;
      }
      await refreshAuth();
      router.push(data.user?.role === "ADMIN" && redirectTo === "/" ? "/admin" : redirectTo);
      router.refresh();
    } catch {
      setError(t.common.error);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-7 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <DevirLogo className="w-12 h-12" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            {t.auth.loginTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.auth.loginSubtitle}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm font-medium text-red-600 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@site.com"
              className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              {t.auth.password}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded accent-brand-500"
            />
            {t.auth.rememberMe}
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-500/25 transition-all"
          >
            <LogIn className="w-4 h-4" />
            {loading ? t.common.loading : t.auth.loginBtn}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-bold text-brand-500 hover:underline">
            {t.nav.register}
          </Link>
        </p>

        {/* One-Click Demo Accounts */}
        <div className="pt-5 border-t border-slate-200 dark:border-carbon-800 space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center">
            {t.auth.demoTitle}
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("admin@site.com", "Admin123!")}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-brand-500/30 bg-brand-500/10 hover:bg-brand-500/20 text-left transition-colors"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-brand-600 dark:text-brand-400">
                <ShieldCheck className="w-4 h-4" />
                {t.auth.demoAdmin}
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-300">
                admin@site.com
              </span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("ahmet@site.com", "User123!")}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-carbon-700 hover:border-brand-500/50 text-left transition-colors"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                <User className="w-4 h-4 text-slate-400" />
                {t.auth.demoUser1}
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                ahmet@site.com
              </span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("elif@site.com", "User123!")}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-carbon-700 hover:border-brand-500/50 text-left transition-colors"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                <User className="w-4 h-4 text-slate-400" />
                {t.auth.demoUser2}
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                elif@site.com
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">...</div>}>
      <LoginForm />
    </Suspense>
  );
}
