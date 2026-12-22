import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CITY_COORDINATES } from "@/lib/constants";

export async function GET() {
  try {
    const riders = await prisma.user.findMany({
      where: {
        isBanned: false,
        isLocationVisible: true,
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        id: true,
        fullName: true,
        city: true,
        avatarUrl: true,
        bio: true,
        bikeInfo: true,
        ridingStyle: true,
        ridingStatus: true,
        locationLabel: true,
        latitude: true,
        longitude: true,
        lastLocationAt: true,
        _count: {
          select: {
            listings: { where: { status: "APPROVED" } },
            followers: true,
          },
        },
      },
      orderBy: { lastLocationAt: "desc" },
    });

    const formatted = riders
      .filter((r) => r.latitude !== null && r.longitude !== null)
      .map((r) => ({
        id: r.id,
        fullName: r.fullName,
        city: r.city,
        avatarUrl: r.avatarUrl,
        bio: r.bio,
        bikeInfo: r.bikeInfo,
        ridingStyle: r.ridingStyle,
        ridingStatus: r.ridingStatus || "available",
        locationLabel: r.locationLabel || r.city,
        latitude: r.latitude as number,
        longitude: r.longitude as number,
        lastLocationAt: r.lastLocationAt,
        listingsCount: r._count.listings,
        followersCount: r._count.followers,
      }));

    return NextResponse.json({ riders: formatted });
  } catch (err) {
    console.error("[GET /api/riders/locations]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = {
      lastLocationAt: new Date(),
    };

    if (typeof body.isLocationVisible === "boolean") {
      data.isLocationVisible = body.isLocationVisible;
    }

    if (
      typeof body.latitude === "number" &&
      typeof body.longitude === "number" &&
      !Number.isNaN(body.latitude) &&
      !Number.isNaN(body.longitude)
    ) {
      data.latitude = body.latitude;
      data.longitude = body.longitude;
    } else if (typeof body.city === "string" && CITY_COORDINATES[body.city]) {
      const coords = CITY_COORDINATES[body.city];
      data.latitude = coords.lat;
      data.longitude = coords.lng;
      data.city = body.city;
    }

    if (typeof body.locationLabel === "string") {
      data.locationLabel = body.locationLabel.trim() || null;
    }

    if (
      typeof body.ridingStatus === "string" &&
      ["riding", "available", "break", "garage", "emergency"].includes(body.ridingStatus)
    ) {
      data.ridingStatus = body.ridingStatus;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: {
        id: true,
        fullName: true,
        city: true,
        avatarUrl: true,
        bio: true,
        bikeInfo: true,
        ridingStyle: true,
        ridingStatus: true,
        locationLabel: true,
        latitude: true,
        longitude: true,
        isLocationVisible: true,
        lastLocationAt: true,
      },
    });

    return NextResponse.json({ rider: updated });
  } catch (err) {
    console.error("[POST /api/riders/locations]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
