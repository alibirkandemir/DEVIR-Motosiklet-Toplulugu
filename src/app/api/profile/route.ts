import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CITY_COORDINATES } from "@/lib/constants";

async function geocodePlace(query: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tr&q=${encodeURIComponent(
        query
      )}`,
      {
        headers: { "User-Agent": "DevirMotoSocial/1.0" },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const items = await res.json();
    if (Array.isArray(items) && items[0]?.lat && items[0]?.lon) {
      return { lat: Number(items[0].lat), lng: Number(items[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.fullName === "string" && body.fullName.trim()) {
      data.fullName = body.fullName.trim();
    }
    if (typeof body.phone === "string" && body.phone.trim()) {
      data.phone = body.phone.trim();
    }
    if (typeof body.city === "string" && body.city.trim()) {
      data.city = body.city.trim();
    }
    if (typeof body.avatarUrl === "string") {
      data.avatarUrl = body.avatarUrl || null;
    }
    if (typeof body.bio === "string") {
      data.bio = body.bio.trim() || null;
    }
    if (typeof body.bikeInfo === "string") {
      data.bikeInfo = body.bikeInfo.trim() || null;
    }
    if (typeof body.ridingStyle === "string") {
      data.ridingStyle = body.ridingStyle.trim() || null;
    }
    if (
      typeof body.ridingStatus === "string" &&
      ["riding", "available", "break", "garage", "emergency"].includes(body.ridingStatus)
    ) {
      data.ridingStatus = body.ridingStatus;
    }
    if (typeof body.locationLabel === "string") {
      data.locationLabel = body.locationLabel.trim() || null;
    }
    if (typeof body.isLocationVisible === "boolean") {
      data.isLocationVisible = body.isLocationVisible;
    }
    if (body.preferredLang === "tr" || body.preferredLang === "en") {
      data.preferredLang = body.preferredLang;
    }

    // Sync map coordinates when city or locationLabel changes
    const nextCity = typeof data.city === "string" ? data.city : user.city;
    const nextLocationLabel =
      data.locationLabel !== undefined
        ? (data.locationLabel as string | null)
        : user.locationLabel || null;

    const cityChanged = typeof data.city === "string" && data.city !== user.city;
    const labelChanged =
      typeof body.locationLabel === "string" &&
      (body.locationLabel.trim() || null) !== (user.locationLabel || null);

    if (
      typeof body.latitude === "number" &&
      typeof body.longitude === "number" &&
      !Number.isNaN(body.latitude) &&
      !Number.isNaN(body.longitude)
    ) {
      data.latitude = body.latitude;
      data.longitude = body.longitude;
      data.lastLocationAt = new Date();
    } else if (labelChanged || cityChanged) {
      let resolved: { lat: number; lng: number } | null = null;
      if (nextLocationLabel) {
        const query = nextLocationLabel.toLowerCase().includes(nextCity.toLowerCase())
          ? nextLocationLabel
          : `${nextLocationLabel}, ${nextCity}`;
        resolved = await geocodePlace(query);
      }
      if (!resolved && CITY_COORDINATES[nextCity]) {
        resolved = CITY_COORDINATES[nextCity];
      }
      if (resolved) {
        data.latitude = resolved.lat;
        data.longitude = resolved.lng;
        data.lastLocationAt = new Date();
      }
    }

    if (body.newPassword && String(body.newPassword).length >= 6) {
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (!dbUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      const valid = await bcrypt.compare(String(body.currentPassword || ""), dbUser.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Mevcut şifreniz hatalı." }, { status: 400 });
      }
      data.passwordHash = await bcrypt.hash(String(body.newPassword), 10);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        city: true,
        avatarUrl: true,
        bio: true,
        bikeInfo: true,
        ridingStyle: true,
        latitude: true,
        longitude: true,
        locationLabel: true,
        ridingStatus: true,
        isLocationVisible: true,
        lastLocationAt: true,
        role: true,
        preferredLang: true,
        isBanned: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("[PATCH /api/profile]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
