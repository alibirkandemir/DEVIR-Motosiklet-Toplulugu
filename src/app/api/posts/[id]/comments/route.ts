import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const comments = await prisma.postComment.findMany({
      where: { postId },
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
    });
    return NextResponse.json({ comments });
  } catch (err) {
    console.error("[GET /api/posts/[id]/comments]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const content = String(body.content || "").trim();
    if (!content) {
      return NextResponse.json(
        { error: "Yorum boş olamaz." },
        { status: 400 }
      );
    }

    const comment = await prisma.postComment.create({
      data: {
        postId,
        userId: user.id,
        content,
      },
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
    });

    const commentsCount = await prisma.postComment.count({ where: { postId } });
    return NextResponse.json({ comment, commentsCount }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/posts/[id]/comments]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
