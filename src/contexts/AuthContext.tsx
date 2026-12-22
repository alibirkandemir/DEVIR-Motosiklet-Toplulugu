"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { UserProfile } from "@/types";
import { useI18n } from "./I18nContext";

interface AuthContextValue {
  user: UserProfile | null;
  favoriteIds: string[];
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  toggleFavorite: (listingId: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  favoriteIds: [],
  loading: true,
  refreshAuth: async () => {},
  setUser: () => {},
  toggleFavorite: async () => false,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const { setLang } = useI18n();

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setFavoriteIds(Array.isArray(data.favoriteIds) ? data.favoriteIds : []);
        if (data.user?.preferredLang === "tr" || data.user?.preferredLang === "en") {
          setLang(data.user.preferredLang, false);
        }
      }
    } catch {
      setUser(null);
      setFavoriteIds([]);
    } finally {
      setLoading(false);
    }
  }, [setLang]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const toggleFavorite = async (listingId: string): Promise<boolean> => {
    const res = await fetch(`/api/listings/${listingId}/favorite`, {
      method: "POST",
    });
    if (!res.ok) return false;
    const data = await res.json();
    setFavoriteIds((prev) =>
      data.favorited
        ? Array.from(new Set([...prev, listingId]))
        : prev.filter((id) => id !== listingId)
    );
    return true;
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setFavoriteIds([]);
  };

  return (
    <AuthContext.Provider
      value={{ user, favoriteIds, loading, refreshAuth, setUser, toggleFavorite, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
