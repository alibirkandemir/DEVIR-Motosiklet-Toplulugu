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
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const action = body.action as "RESOLVE_REMOVE" | "DISMISS";

    const existing = await prisma.report.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (action === "RESOLVE_REMOVE") {
      await prisma.listing.update({
        where: { id: existing.listingId },
        data: {
          status: "REJECTED",
          rejectionReason: "Şikayet incelemesi sonucu yayından kaldırıldı.",
        },
      });
      const report = await prisma.report.update({
        where: { id },
        data: { status: "RESOLVED" },
      });
      return NextResponse.json({ report });
    }

    const report = await prisma.report.update({
      where: { id },
      data: { status: "DISMISSED" },
    });
    return NextResponse.json({ report });
  } catch (err) {
    console.error("[PATCH /api/admin/reports/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
