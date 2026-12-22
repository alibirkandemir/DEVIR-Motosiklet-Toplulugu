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
    const data: Record<string, unknown> = {};

    if (body.status === "APPROVED") {
      data.status = "APPROVED";
      data.rejectionReason = null;
    } else if (body.status === "REJECTED") {
      data.status = "REJECTED";
      data.rejectionReason = String(body.rejectionReason || "Admin tarafından reddedildi.").trim();
    } else if (body.status === "PENDING" || body.status === "SOLD") {
      data.status = body.status;
    }

    if (typeof body.isUrgent === "boolean") data.isUrgent = body.isUrgent;
    if (typeof body.isFeatured === "boolean") data.isFeatured = body.isFeatured;

    const listing = await prisma.listing.update({
      where: { id },
      data,
    });

    return NextResponse.json({ listing });
  } catch (err) {
    console.error("[PATCH /api/admin/listings/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.listing.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/listings/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
