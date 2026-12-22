import React, { Suspense } from "react";
import { HomeClient } from "@/components/listings/HomeClient";

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="h-64 rounded-3xl bg-slate-200 dark:bg-carbon-800 animate-pulse" />
        </div>
      }
    >
      <HomeClient />
    </Suspense>
  );
}
