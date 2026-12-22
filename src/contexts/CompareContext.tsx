"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface ComparePreview {
  id: string;
  title: string;
  brand: string;
  model: string;
  price: number;
  image: string;
}

interface CompareContextValue {
  items: ComparePreview[];
  isSelected: (id: string) => boolean;
  toggleCompare: (item: ComparePreview) => { ok: boolean; reason?: string };
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue>({
  items: [],
  isSelected: () => false,
  toggleCompare: () => ({ ok: true }),
  removeCompare: () => {},
  clearCompare: () => {},
});

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ComparePreview[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("devir_compare");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.slice(0, 2));
      }
    } catch {
      // ignore
    }
  }, []);

  const persist = (next: ComparePreview[]) => {
    setItems(next);
    try {
      localStorage.setItem("devir_compare", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const isSelected = (id: string) => items.some((i) => i.id === id);

  const toggleCompare = (item: ComparePreview) => {
    if (items.some((i) => i.id === item.id)) {
      persist(items.filter((i) => i.id !== item.id));
      return { ok: true };
    }
    if (items.length >= 2) {
      return { ok: false, reason: "max_two" };
    }
    persist([...items, item]);
    return { ok: true };
  };

  const removeCompare = (id: string) => {
    persist(items.filter((i) => i.id !== id));
  };

  const clearCompare = () => {
    persist([]);
  };

  return (
    <CompareContext.Provider
      value={{ items, isSelected, toggleCompare, removeCompare, clearCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
