import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const messages = await prisma.message.findMany({
      where: {
        OR: [{ senderId: user.id }, { receiverId: user.id }],
      },
      include: {
        listing: { select: { id: true, title: true, price: true, images: true, brand: true, model: true } },
        sender: { select: { id: true, fullName: true, avatarUrl: true, city: true } },
        receiver: { select: { id: true, fullName: true, avatarUrl: true, city: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    // Mark received messages as read
    await prisma.message.updateMany({
      where: { receiverId: user.id, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("[GET /api/messages]", err);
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
    const listingId = String(body.listingId || "");
    const receiverId = String(body.receiverId || "");
    const content = String(body.content || "").trim();

    if (!listingId || !receiverId || !content) {
      return NextResponse.json({ error: "Mesaj içeriği boş olamaz." }, { status: 400 });
    }

    if (receiverId === user.id) {
      return NextResponse.json({ error: "Kendinize mesaj gönderemezsiniz." }, { status: 400 });
    }

    const message = await prisma.message.create({
      data: {
        listingId,
        senderId: user.id,
        receiverId,
        content,
      },
      include: {
        listing: { select: { id: true, title: true, price: true, images: true, brand: true, model: true } },
        sender: { select: { id: true, fullName: true, avatarUrl: true, city: true } },
        receiver: { select: { id: true, fullName: true, avatarUrl: true, city: true } },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/messages]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
