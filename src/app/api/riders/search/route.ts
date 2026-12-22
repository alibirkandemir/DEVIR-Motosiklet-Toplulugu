import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const city = searchParams.get("city")?.trim() || "";
    const style = searchParams.get("style")?.trim() || "";
    const currentUser = await getCurrentUser();

    const where: Prisma.UserWhereInput = {
      isBanned: false,
    };

    if (city) where.city = city;
    if (style) where.ridingStyle = style;

    if (q) {
      where.OR = [
        { fullName: { contains: q } },
        { bikeInfo: { contains: q } },
        { city: { contains: q } },
        { locationLabel: { contains: q } },
        { bio: { contains: q } },
      ];
    }

    const riders = await prisma.user.findMany({
      where,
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
        createdAt: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
            listings: { where: { status: "APPROVED" } },
          },
        },
        followers: currentUser
          ? { where: { followerId: currentUser.id }, select: { id: true } }
          : false,
      },
      orderBy: [{ followers: { _count: "desc" } }, { createdAt: "desc" }],
      take: 50,
    });

    const formatted = riders.map((r) => ({
      id: r.id,
      fullName: r.fullName,
      city: r.city,
      avatarUrl: r.avatarUrl,
      bio: r.bio,
      bikeInfo: r.bikeInfo,
      ridingStyle: r.ridingStyle,
      ridingStatus: r.ridingStatus || "available",
      locationLabel: r.locationLabel || r.city,
      createdAt: r.createdAt,
      followersCount: r._count.followers,
      followingCount: r._count.following,
      postsCount: r._count.posts,
      listingsCount: r._count.listings,
      isFollowing: Array.isArray(r.followers) ? r.followers.length > 0 : false,
    }));

    return NextResponse.json({ riders: formatted });
  } catch (err) {
    console.error("[GET /api/riders/search]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
