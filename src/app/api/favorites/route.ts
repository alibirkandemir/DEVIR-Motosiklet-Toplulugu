import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const favorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      include: {
        listing: {
          include: {
            user: {
              select: { id: true, fullName: true, city: true, avatarUrl: true, createdAt: true },
            },
            offers: { where: { status: "ACCEPTED" }, select: { id: true, amount: true, status: true }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      listings: favorites.map((f) => f.listing),
    });
  } catch (err) {
    console.error("[GET /api/favorites]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
