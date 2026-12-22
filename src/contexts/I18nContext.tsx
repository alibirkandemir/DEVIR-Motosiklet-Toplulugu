"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { tr, type Dictionary } from "@/locales/tr";
import { en } from "@/locales/en";

export type Lang = "tr" | "en";

interface I18nContextValue {
  lang: Lang;
  t: Dictionary;
  setLang: (lang: Lang, syncServer?: boolean) => void;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "tr",
  t: tr,
  setLang: () => {},
});

function readLangCookie(): Lang | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)devir_lang=(tr|en)/);
  return match ? (match[1] as Lang) : null;
}

function writeLangCookie(lang: Lang) {
  if (typeof document === "undefined") return;
  document.cookie = `devir_lang=${lang}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("tr");

  useEffect(() => {
    const cookieLang = readLangCookie();
    if (cookieLang === "en" || cookieLang === "tr") {
      setLangState(cookieLang);
      document.documentElement.lang = cookieLang;
    }
  }, []);

  const setLang = (next: Lang, syncServer = true) => {
    setLangState(next);
    writeLangCookie(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
    if (syncServer) {
      fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLang: next }),
      }).catch(() => {});
    }
  };

  const t = lang === "en" ? en : tr;

  return (
    <I18nContext.Provider value={{ lang, t, setLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
