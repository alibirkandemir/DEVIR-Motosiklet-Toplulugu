"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { ListingWizard } from "@/components/wizard/ListingWizard";

export default function NewListingPage() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?redirect=/listings/new");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-slate-500">
        {t.common.loading}
      </div>
    );
  }

  return <ListingWizard />;
}
