import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.offer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Teklif bulunamadı" }, { status: 404 });
    }

    if (existing.sellerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const action = body.action as "ACCEPTED" | "REJECTED" | "COUNTERED";
    const counterAmount = body.counterAmount ? Math.round(Number(body.counterAmount)) : null;

    if (!["ACCEPTED", "REJECTED", "COUNTERED"].includes(action)) {
      return NextResponse.json({ error: "Geçersiz işlem" }, { status: 400 });
    }

    if (action === "COUNTERED" && (!counterAmount || counterAmount <= 0)) {
      return NextResponse.json({ error: "Geçerli bir karşı teklif tutarı girin" }, { status: 400 });
    }

    const offer = await prisma.offer.update({
      where: { id },
      data: {
        status: action,
        counterAmount: action === "COUNTERED" ? counterAmount : existing.counterAmount,
      },
    });

    return NextResponse.json({ offer });
  } catch (err) {
    console.error("[PATCH /api/offers/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
