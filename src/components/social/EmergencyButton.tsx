"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";

interface EmergencyButtonProps {
  compact?: boolean;
  onTriggered?: () => void;
}

export function EmergencyButton({ compact = false, onTriggered }: EmergencyButtonProps) {
  const { user, refreshAuth } = useAuth();
  const { lang } = useI18n();
  const router = useRouter();

  const [modalOpen, setModalOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");

  if (!user) return null;

  const isEmergency = user.ridingStatus === "emergency";

  const getDeviceCoords = (): Promise<{ lat: number; lng: number } | null> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve(null),
            { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    });

  const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=${lang}`
      );
      if (!res.ok) return null;
      const data = await res.json();
      const addr = data?.address;
      if (!addr) return null;
      const parts = [
        addr.road || addr.neighbourhood || addr.suburb,
        addr.town || addr.county || addr.city_district,
        addr.province || addr.city || addr.state,
      ].filter(Boolean);
      return parts.slice(0, 3).join(", ") || null;
    } catch {
      return null;
    }
  };

  const handleActivateSOS = async () => {
    setBusy(true);
    setDoneMsg("");
    try {
      const coords = await getDeviceCoords();
      let locationLabel: string | undefined = undefined;
      if (coords) {
        const resolved = await reverseGeocode(coords.lat, coords.lng);
        locationLabel =
          resolved || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`;
      }

      const res = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          active: true,
          latitude: coords?.lat,
          longitude: coords?.lng,
          locationLabel,
          note: note.trim(),
        }),
      });

      if (res.ok) {
        await refreshAuth();
        window.dispatchEvent(new CustomEvent("devir:emergency-changed"));
        onTriggered?.();
        setNote("");
        setDoneMsg(
          lang === "tr"
            ? "Acil durum bildirildi! Haritada konumunuz kırmızı oldu ve acil durum gönderiniz paylaşıldı."
            : "Emergency alert sent! Your map pin is now red and an SOS post has been shared."
        );
        setTimeout(() => {
          setModalOpen(false);
          setDoneMsg("");
          router.refresh();
        }, 1600);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCancelSOS = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: false }),
      });
      if (res.ok) {
        await refreshAuth();
        window.dispatchEvent(new CustomEvent("devir:emergency-changed"));
        onTriggered?.();
        setModalOpen(false);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-xl font-extrabold transition-all shrink-0 ${
          compact ? "px-2.5 py-2 text-xs" : "px-3.5 py-2 text-xs sm:text-sm"
        } ${
          isEmergency
            ? "bg-red-600 text-white shadow-lg shadow-red-600/40 animate-pulse ring-2 ring-red-400"
            : "bg-red-600/15 hover:bg-red-600 text-red-600 dark:text-red-400 hover:text-white border border-red-500/40"
        }`}
        title={lang === "tr" ? "Acil Durum (SOS)" : "Emergency (SOS)"}
      >
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>
          {isEmergency
            ? lang === "tr"
              ? "ACİL AKTİF"
              : "SOS ACTIVE"
            : lang === "tr"
            ? "SOS"
            : "SOS"}
        </span>
      </button>

      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => !busy && setModalOpen(false)}
            className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-carbon-900 border-2 border-red-500/60 p-6 space-y-4 shadow-2xl"
            >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {isEmergency
                      ? lang === "tr"
                        ? "Acil Durum Aktif"
                        : "Emergency Active"
                      : lang === "tr"
                      ? "Acil Durum Bildir (SOS)"
                      : "Trigger Emergency (SOS)"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isEmergency
                      ? lang === "tr"
                        ? "Şu an haritada kırmızı alarm durumundasınız."
                        : "Your pin is currently showing red emergency alert on the map."
                      : lang === "tr"
                      ? "Haritadaki çemberiniz kırmızıya döner ve konumunuzla otomatik acil durum gönderisi paylaşılır."
                      : "Turns your map ring red and automatically shares an emergency post with your Google Maps location."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isEmergency ? (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {lang === "tr"
                      ? "Kısa Not (Opsiyonel — Örn: Yolda kaldım / Lastik patladı)"
                      : "Short Note (Optional — e.g. Breakdown / Flat tire)"}
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      lang === "tr"
                        ? "Durumunuzu kısaca yazabilirsiniz..."
                        : "Briefly describe your situation..."
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-red-500 focus:outline-none"
                  />
                </div>

                {doneMsg && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{doneMsg}</span>
                  </div>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-carbon-700 text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    {lang === "tr" ? "Vazgeç" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleActivateSOS}
                    className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-lg shadow-red-600/30"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldAlert className="w-4 h-4" />
                    )}
                    {lang === "tr" ? "ACİL DURUM BİLDİR" : "SEND SOS ALERT"}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-carbon-700 text-xs font-bold"
                >
                  {lang === "tr" ? "Kapat" : "Close"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCancelSOS}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  {lang === "tr" ? "Güvendeyim (Kapat)" : "I'm Safe (Cancel SOS)"}
                </button>
              </div>
            )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
