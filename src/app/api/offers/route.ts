import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [incoming, outgoing] = await Promise.all([
      prisma.offer.findMany({
        where: { sellerId: user.id },
        include: {
          listing: { select: { id: true, title: true, price: true, images: true, brand: true, model: true } },
          buyer: { select: { id: true, fullName: true, phone: true, city: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.offer.findMany({
        where: { buyerId: user.id },
        include: {
          listing: { select: { id: true, title: true, price: true, images: true, brand: true, model: true } },
          seller: { select: { id: true, fullName: true, phone: true, city: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ incoming, outgoing });
  } catch (err) {
    console.error("[GET /api/offers]", err);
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
    const amount = Math.round(Number(body.amount));
    const note = body.note ? String(body.note).trim() : null;

    if (!listingId || Number.isNaN(amount) || amount <= 0) {
      return NextResponse.json({ error: "Geçerli bir teklif tutarı girin." }, { status: 400 });
    }

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing || listing.status !== "APPROVED") {
      return NextResponse.json({ error: "İlan bulunamadı veya yayında değil." }, { status: 404 });
    }

    if (listing.userId === user.id) {
      return NextResponse.json({ error: "Kendi ilanınıza teklif veremezsiniz." }, { status: 400 });
    }

    const offer = await prisma.offer.create({
      data: {
        listingId,
        buyerId: user.id,
        sellerId: listing.userId,
        amount,
        note,
        status: "PENDING",
      },
    });

    return NextResponse.json({ offer }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/offers]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
