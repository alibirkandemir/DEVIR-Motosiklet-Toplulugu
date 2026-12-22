import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const currentUser = await getCurrentUser();

    const seller = await prisma.user.findUnique({
      where: { id },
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
        createdAt: true,
        isBanned: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
          },
        },
      },
    });

    if (!seller || seller.isBanned) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    let isFollowing = false;
    if (currentUser && currentUser.id !== id) {
      const follow = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: currentUser.id,
            followingId: id,
          },
        },
      });
      isFollowing = Boolean(follow);
    }

    const [listings, rawPosts] = await Promise.all([
      prisma.listing.findMany({
        where: { userId: id, status: "APPROVED" },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              city: true,
              avatarUrl: true,
              createdAt: true,
            },
          },
          offers: {
            where: { status: "ACCEPTED" },
            select: { id: true, amount: true, status: true },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.post.findMany({
        where: { userId: id },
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
            take: 20,
          },
          _count: { select: { likes: true, comments: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const posts = rawPosts.map((p) => ({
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

    return NextResponse.json({
      seller: {
        ...seller,
        followersCount: seller._count.followers,
        followingCount: seller._count.following,
        postsCount: seller._count.posts,
        isFollowing,
      },
      listings,
      posts,
    });
  } catch (err) {
    console.error("[GET /api/sellers/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
