import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { CITY_COORDINATES } from "@/lib/constants";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const active = body.active !== false;

    if (!active) {
      const [updated] = await Promise.all([
        prisma.user.update({
          where: { id: user.id },
          data: {
            ridingStatus: "available",
            lastLocationAt: new Date(),
          },
          select: {
            id: true,
            fullName: true,
            ridingStatus: true,
          },
        }),
        prisma.post.deleteMany({
          where: {
            userId: user.id,
            bikeTag: "🚨 ACİL DURUM",
          },
        }),
      ]);
      return NextResponse.json({ active: false, rider: updated });
    }

    // Resolve coordinates: device GPS > user's saved coords > city fallback
    const fallback = CITY_COORDINATES[user.city] || { lat: 41.0082, lng: 28.9784 };
    const latitude =
      typeof body.latitude === "number" && !Number.isNaN(body.latitude)
        ? body.latitude
        : user.latitude ?? fallback.lat;
    const longitude =
      typeof body.longitude === "number" && !Number.isNaN(body.longitude)
        ? body.longitude
        : user.longitude ?? fallback.lng;

    const locationLabel =
      typeof body.locationLabel === "string" && body.locationLabel.trim()
        ? body.locationLabel.trim()
        : user.locationLabel || `${user.city} (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;

    const note =
      typeof body.note === "string" && body.note.trim() ? body.note.trim() : "";

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        ridingStatus: "emergency",
        latitude,
        longitude,
        locationLabel,
        isLocationVisible: true,
        lastLocationAt: new Date(),
      },
      select: {
        id: true,
        fullName: true,
        city: true,
        avatarUrl: true,
        bikeInfo: true,
        ridingStatus: true,
        locationLabel: true,
        latitude: true,
        longitude: true,
        isLocationVisible: true,
        lastLocationAt: true,
      },
    });

    const postContent = [
      "🚨 ACİL DURUM (SOS)! Bu hesabın sahibi acil bir durum içerisinde!",
      note ? `Not: ${note}` : null,
      `📍 Konum: ${locationLabel}`,
      `📞 İletişim: ${user.phone}`,
      "Yakındaysanız lütfen konum bağlantısına tıklayarak Google Maps üzerinden ulaşın veya iletişime geçin.",
    ]
      .filter(Boolean)
      .join("\n");

    const post = await prisma.post.create({
      data: {
        userId: user.id,
        content: postContent,
        bikeTag: "🚨 ACİL DURUM",
        location: locationLabel,
        latitude,
        longitude,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            city: true,
            avatarUrl: true,
            bikeInfo: true,
            ridingStyle: true,
            ridingStatus: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        active: true,
        rider: updatedUser,
        post: {
          ...post,
          likedByMe: false,
          likesCount: 0,
          commentsCount: 0,
          comments: [],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/emergency]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
