import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null, favoriteIds: [] });
    }
    const favorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { listingId: true },
    });
    return NextResponse.json({
      user,
      favoriteIds: favorites.map((f) => f.listingId),
    });
  } catch (err) {
    console.error("[GET /api/auth/me]", err);
    return NextResponse.json({ user: null, favoriteIds: [] });
  }
}
