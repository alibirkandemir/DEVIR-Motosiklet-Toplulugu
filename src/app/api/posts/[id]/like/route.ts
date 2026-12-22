import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.postLike.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: user.id,
        },
      },
    });

    let liked = false;
    if (existing) {
      await prisma.postLike.delete({ where: { id: existing.id } });
      liked = false;
    } else {
      await prisma.postLike.create({
        data: { postId, userId: user.id },
      });
      liked = true;
    }

    const likesCount = await prisma.postLike.count({ where: { postId } });
    return NextResponse.json({ liked, likesCount });
  } catch (err) {
    console.error("[POST /api/posts/[id]/like]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
