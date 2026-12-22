import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.id === targetId) {
      return NextResponse.json({ error: "Kendinizi takip edemezsiniz." }, { status: 400 });
    }

    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: user.id,
          followingId: targetId,
        },
      },
    });

    let following = false;
    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      following = false;
    } else {
      await prisma.follow.create({
        data: {
          followerId: user.id,
          followingId: targetId,
        },
      });
      following = true;
    }

    const followersCount = await prisma.follow.count({
      where: { followingId: targetId },
    });

    return NextResponse.json({ following, followersCount });
  } catch (err) {
    console.error("[POST /api/riders/[id]/follow]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
