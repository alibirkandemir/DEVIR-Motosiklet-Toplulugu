"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bike,
  Upload,
  Video,
  Star,
  Trash2,
  Flame,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import { useI18n } from "@/contexts/I18nContext";
import { PaintSchemaSVG } from "@/components/paint/PaintSchemaSVG";
import {
  MOTORCYCLE_BRANDS,
  TURKEY_CITIES,
  FUEL_TYPES,
  TRANSMISSIONS,
  COLORS,
  createDefaultPaintSchema,
  type PaintSchemaMap,
} from "@/lib/constants";
import type { ListingItem } from "@/types";
import { normalizeImages, normalizePaintSchema } from "@/lib/utils";

interface ListingWizardProps {
  initialListing?: ListingItem;
}

export function ListingWizard({ initialListing }: ListingWizardProps) {
  const { t } = useI18n();
  const router = useRouter();
  const isEdit = Boolean(initialListing);

  const [step, setStep] = useState(1);
  const [brand, setBrand] = useState(initialListing?.brand || "Yamaha");
  const [model, setModel] = useState(initialListing?.model || "MT-07");
  const [title, setTitle] = useState(initialListing?.title || "");
  const [year, setYear] = useState(String(initialListing?.year || 2023));
  const [km, setKm] = useState(String(initialListing?.km || 8500));
  const [engineCc, setEngineCc] = useState(String(initialListing?.engineCc || 689));
  const [horsepower, setHorsepower] = useState(String(initialListing?.horsepower || 73));
  const [fuelType, setFuelType] = useState(initialListing?.fuelType || "gasoline");
  const [transmission, setTransmission] = useState(
    initialListing?.transmission || "manual"
  );
  const [color, setColor] = useState(initialListing?.color || "blue");
  const [city, setCity] = useState(initialListing?.city || "İstanbul");
  const [district, setDistrict] = useState(initialListing?.district || "Kadıköy");

  const [paintSchema, setPaintSchema] = useState<PaintSchemaMap>(
    initialListing
      ? normalizePaintSchema(initialListing.paintSchema)
      : createDefaultPaintSchema()
  );

  const [images, setImages] = useState<string[]>(
    initialListing ? normalizeImages(initialListing.images) : []
  );
  const [videoUrl, setVideoUrl] = useState<string>(initialListing?.videoUrl || "");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [price, setPrice] = useState(String(initialListing?.price || ""));
  const [description, setDescription] = useState(initialListing?.description || "");

  const [isUrgent, setIsUrgent] = useState(initialListing?.isUrgent || false);
  const [isFeatured, setIsFeatured] = useState(initialListing?.isFeatured || false);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const brandsMap = MOTORCYCLE_BRANDS;
  const brandList = Object.keys(brandsMap);
  const modelList = useMemo(() => brandsMap[brand] || [], [brandsMap, brand]);
  const districtList = useMemo(() => TURKEY_CITIES[city] || [], [city]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.common.error);
        return;
      }
      setImages((prev) => [...prev, ...(data.urls || [])]);
    } catch {
      setError(t.common.error);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const makeCover = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(idx, 1);
      return [picked, ...next];
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.common.error);
        return;
      }
      if (data.urls?.[0]) setVideoUrl(data.urls[0]);
    } catch {
      setError(t.common.error);
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
  };

  const validateStep = (s: number): boolean => {
    setError("");
    if (s === 1) {
      if (!title.trim() || !brand || !model || !year || !km || !engineCc || !horsepower) {
        setError(t.wizard.fillRequired);
        return false;
      }
    }
    if (s === 3) {
      if (images.length === 0) {
        setError(t.wizard.minOneImage);
        return false;
      }
      if (!price || Number(price) <= 0 || !description.trim()) {
        setError(t.wizard.fillRequired);
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(3)) return;
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        category: "MOTORCYCLE",
        brand,
        model,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        year: Number(year),
        km: Number(km),
        engineCc: Number(engineCc),
        horsepower: Number(horsepower),
        fuelType,
        transmission,
        color,
        city,
        district,
        paintSchema,
        images,
        videoUrl: videoUrl || null,
        isUrgent,
        isFeatured,
      };

      const res = await fetch(
        isEdit ? `/api/listings/${initialListing!.id}` : "/api/listings",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.common.error);
        return;
      }

      router.push("/dashboard?created=1");
      router.refresh();
    } catch {
      setError(t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: t.wizard.step1 },
    { num: 2, label: t.wizard.step2 },
    { num: 3, label: t.wizard.step3 },
    { num: 4, label: t.wizard.step4 },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          {isEdit ? t.wizard.editPageTitle : t.wizard.pageTitle}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t.wizard.subtitle}
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => s.num < step && setStep(s.num)}
            className={`flex items-center gap-2 p-3 rounded-2xl border text-left transition-all ${
              step === s.num
                ? "border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-400"
                : step > s.num
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 text-slate-500"
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                step === s.num
                  ? "bg-brand-500 text-white"
                  : step > s.num
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-200 dark:bg-carbon-800"
              }`}
            >
              {step > s.num ? "✓" : s.num}
            </span>
            <span className="text-xs font-bold truncate">{s.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm font-bold text-red-600 dark:text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Step 1: Motorcycle Info */}
      {step === 1 && (
        <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-500/15 text-brand-500 font-extrabold text-sm">
            <Bike className="w-5 h-5" />
            {t.home.motorcycles}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold">{t.wizard.titleLabel}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.wizard.titlePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.filters.brand}</label>
              <select
                value={brand}
                onChange={(e) => {
                  const b = e.target.value;
                  setBrand(b);
                  setModel((brandsMap[b] && brandsMap[b][0]) || "");
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              >
                {brandList.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.filters.model}</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
              >
                {modelList.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.year}</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.km}</label>
              <input
                type="number"
                value={km}
                onChange={(e) => setKm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.engineCc} (cc)</label>
              <input
                type="number"
                value={engineCc}
                onChange={(e) => setEngineCc(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.horsepower} (HP)</label>
              <input
                type="number"
                value={horsepower}
                onChange={(e) => setHorsepower(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.fuelType}</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {t.specs.fuel[f]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.transmission}</label>
              <select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              >
                {TRANSMISSIONS.map((tr) => (
                  <option key={tr} value={tr}>
                    {t.specs.trans[tr]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.specs.color}</label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              >
                {COLORS.map((c) => (
                  <option key={c} value={c}>
                    {t.specs.colors[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.filters.city}</label>
              <select
                value={city}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setCity(nextCity);
                  setDistrict((TURKEY_CITIES[nextCity] && TURKEY_CITIES[nextCity][0]) || "");
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              >
                {Object.keys(TURKEY_CITIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">{t.filters.district}</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3 py-2.5 text-sm"
              >
                {districtList.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Interactive Paint Schema */}
      {step === 2 && (
        <PaintSchemaSVG
          brand={brand}
          model={model}
          color={color}
          value={paintSchema}
          interactive
          onChange={setPaintSchema}
        />
      )}

      {/* Step 3: Photos, Price & Description */}
      {step === 3 && (
        <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 space-y-6">
          <div className="space-y-3">
            <label className="block text-sm font-black">{t.wizard.uploadPhotos}</label>
            <p className="text-xs text-slate-500">{t.wizard.uploadHint}</p>

            <label className="flex flex-col items-center justify-center gap-2 p-8 rounded-2xl border-2 border-dashed border-slate-300 dark:border-carbon-700 hover:border-brand-500 cursor-pointer bg-slate-50 dark:bg-carbon-850 transition-colors">
              <Upload className="w-8 h-8 text-brand-500" />
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {uploading ? t.wizard.uploading : t.wizard.uploadPhotos}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {images.map((url, idx) => (
                  <div
                    key={url + idx}
                    className={`relative rounded-2xl overflow-hidden border-2 aspect-[16/10] bg-carbon-950 ${
                      idx === 0 ? "border-brand-500" : "border-slate-200 dark:border-carbon-700"
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-brand-500 text-white">
                          <Star className="w-3 h-3 fill-current" />
                          {t.wizard.coverBadge}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makeCover(idx)}
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/70 text-white hover:bg-brand-500"
                        >
                          {t.wizard.setCover}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="p-1 rounded-md bg-black/70 text-white hover:bg-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Vehicle Video Upload */}
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-carbon-800">
            <label className="block text-sm font-black flex items-center gap-2">
              <Video className="w-4 h-4 text-brand-500" />
              {t.wizard.uploadVideo}
            </label>
            <p className="text-xs text-slate-500">{t.wizard.uploadVideoHint}</p>

            {videoUrl ? (
              <div className="space-y-2">
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  className="w-full max-h-72 rounded-2xl bg-black border border-slate-200 dark:border-carbon-700"
                />
                <button
                  type="button"
                  onClick={() => setVideoUrl("")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-600 hover:text-white text-xs font-bold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.wizard.removeVideo}
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-carbon-700 hover:border-brand-500 cursor-pointer bg-slate-50 dark:bg-carbon-850 transition-colors">
                <Video className="w-7 h-7 text-brand-500" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {uploadingVideo ? t.wizard.uploading : t.wizard.uploadVideo}
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold">{t.wizard.priceLabel}</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Örn: 385000"
              className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-3 text-base font-extrabold"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold">{t.wizard.descLabel}</label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.wizard.descPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      )}

      {/* Step 4: Free Publish & Optional Doping */}
      {step === 4 && (
        <div className="rounded-3xl border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 space-y-5">
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
                {t.wizard.freePublishTitle}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {t.wizard.freePublishDesc}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-500">
              {t.wizard.dopingTitle}
            </h3>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 dark:border-carbon-700 cursor-pointer hover:border-red-500/60 transition-colors">
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-red-500"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 font-extrabold text-sm text-slate-900 dark:text-white">
                  <Flame className="w-4 h-4 text-red-500" />
                  {t.wizard.urgentLabel}
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.wizard.urgentDesc}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 dark:border-carbon-700 cursor-pointer hover:border-brand-500/60 transition-colors">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-brand-500"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 font-extrabold text-sm text-slate-900 dark:text-white">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  {t.wizard.featuredLabel}
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.wizard.featuredDesc}
                </p>
              </div>
            </label>
          </div>

          {!isEdit && (
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
              {t.wizard.pendingNotice}
            </p>
          )}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-3">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-carbon-700 font-bold text-sm hover:border-brand-500"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.wizard.prev}
          </button>
        ) : (
          <div />
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-lg shadow-brand-500/25"
          >
            {t.wizard.next}
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-brand-500/30"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting
              ? t.common.loading
              : isEdit
              ? t.wizard.saveChanges
              : t.wizard.submit}
          </button>
        )}
      </div>
    </div>
  );
}
