"use client";

import React, { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { ListingWizard } from "@/components/wizard/ListingWizard";
import type { ListingItem } from "@/types";

export default function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, loading: authLoading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [listing, setListing] = useState<ListingItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/login?redirect=/listings/${id}/edit`);
      return;
    }
    if (user) {
      fetch(`/api/listings/${id}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setListing(d?.listing || null))
        .finally(() => setLoading(false));
    }
  }, [id, user, authLoading, router]);

  if (authLoading || loading) {
    return <div className="p-12 text-center text-slate-500">{t.common.loading}</div>;
  }

  if (!listing || (user && listing.userId !== user.id && user.role !== "ADMIN")) {
    return <div className="p-12 text-center text-red-500">{t.admin.accessDenied}</div>;
  }

  return <ListingWizard initialListing={listing} />;
}
