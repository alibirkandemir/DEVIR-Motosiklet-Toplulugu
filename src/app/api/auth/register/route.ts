import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signSessionToken, setSessionCookie } from "@/lib/auth";
import { CITY_COORDINATES } from "@/lib/constants";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const city = String(body.city || "").trim();
    const password = String(body.password || "");
    const preferredLang = body.preferredLang === "en" ? "en" : "tr";

    if (!fullName || !email || !phone || !city || password.length < 6) {
      return NextResponse.json(
        { error: "Lütfen tüm alanları eksiksiz doldurun (şifre en az 6 karakter)." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "email_exists" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const coords = CITY_COORDINATES[city] || { lat: 41.0082, lng: 28.9784 };
    // Add slight random jitter (~1-2km) so new riders in the same city don't overlap identically
    const latJitter = (Math.random() - 0.5) * 0.02;
    const lngJitter = (Math.random() - 0.5) * 0.02;

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        phone,
        city,
        latitude: coords.lat + latJitter,
        longitude: coords.lng + lngJitter,
        locationLabel: city,
        ridingStatus: "available",
        isLocationVisible: true,
        lastLocationAt: new Date(),
        role: "USER",
        preferredLang,
      },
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

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      email: user.email,
    });
    await setSessionCookie(token, true);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
