import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const feed = searchParams.get("feed"); // "following" | "all"
    const currentUser = await getCurrentUser();

    const where: Prisma.PostWhereInput = {
      user: { isBanned: false },
    };

    if (userId) {
      where.userId = userId;
    } else if (feed === "following" && currentUser) {
      const following = await prisma.follow.findMany({
        where: { followerId: currentUser.id },
        select: { followingId: true },
      });
      const ids = following.map((f) => f.followingId);
      ids.push(currentUser.id);
      where.userId = { in: ids };
    }

    const posts = await prisma.post.findMany({
      where,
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
        likes: currentUser
          ? { where: { userId: currentUser.id }, select: { id: true } }
          : false,
        comments: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                bikeInfo: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
          take: 25,
        },
        _count: {
          select: { likes: true, comments: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const formatted = posts.map((p) => ({
      id: p.id,
      userId: p.userId,
      content: p.content,
      imageUrl: p.imageUrl,
      bikeTag: p.bikeTag,
      location: p.location,
      latitude: p.latitude,
      longitude: p.longitude,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      user: p.user,
      likedByMe: Array.isArray(p.likes) ? p.likes.length > 0 : false,
      likesCount: p._count.likes,
      commentsCount: p._count.comments,
      comments: p.comments,
    }));

    return NextResponse.json({ posts: formatted });
  } catch (err) {
    console.error("[GET /api/posts]", err);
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
    const content = String(body.content || "").trim();
    const imageUrl =
      typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : null;
    const bikeTag =
      typeof body.bikeTag === "string" && body.bikeTag.trim()
        ? body.bikeTag.trim()
        : user.bikeInfo || null;
    const location =
      typeof body.location === "string" && body.location.trim()
        ? body.location.trim()
        : null;
    const latitude =
      typeof body.latitude === "number" && !Number.isNaN(body.latitude)
        ? body.latitude
        : null;
    const longitude =
      typeof body.longitude === "number" && !Number.isNaN(body.longitude)
        ? body.longitude
        : null;

    if (!content && !imageUrl) {
      return NextResponse.json(
        { error: "Lütfen bir metin yazın veya fotoğraf ekleyin." },
        { status: 400 }
      );
    }

    const post = await prisma.post.create({
      data: {
        userId: user.id,
        content,
        imageUrl,
        bikeTag,
        location,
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
    console.error("[POST /api/posts]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
