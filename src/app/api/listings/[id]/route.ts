import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { normalizePaintSchema } from "@/lib/utils";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();

    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            city: true,
            avatarUrl: true,
            createdAt: true,
            isBanned: true,
          },
        },
        offers: {
          where: { status: "ACCEPTED" },
          select: { id: true, amount: true, status: true },
          take: 1,
        },
        _count: { select: { favorites: true, offers: true } },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const isOwner = user?.id === listing.userId;
    const isAdmin = user?.role === "ADMIN";

    if (
      (listing.status !== "APPROVED" && listing.status !== "SOLD") &&
      !isOwner &&
      !isAdmin
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ listing });
  } catch (err) {
    console.error("[GET /api/listings/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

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

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.isUrgent === "boolean") data.isUrgent = body.isUrgent;
    if (typeof body.isFeatured === "boolean") data.isFeatured = body.isFeatured;
    if (body.status === "SOLD" && (existing.status === "APPROVED" || user.role === "ADMIN")) {
      data.status = "SOLD";
    }

    // Full edit fields
    if (body.title !== undefined) {
      data.category = "MOTORCYCLE";
      data.brand = String(body.brand || existing.brand).trim();
      data.model = String(body.model || existing.model).trim();
      data.title = String(body.title || existing.title).trim();
      data.description = String(body.description || existing.description).trim();
      data.price = Math.round(Number(body.price) || existing.price);
      data.year = Math.round(Number(body.year) || existing.year);
      data.km = Math.round(Number(body.km) || existing.km);
      data.engineCc = Math.round(Number(body.engineCc) || existing.engineCc);
      data.horsepower = Math.round(Number(body.horsepower) || existing.horsepower);
      data.fuelType = String(body.fuelType || existing.fuelType);
      data.transmission = String(body.transmission || existing.transmission);
      data.color = String(body.color || existing.color);
      data.city = String(body.city || existing.city);
      data.district = String(body.district || existing.district);
      if (body.paintSchema) {
        data.paintSchema = normalizePaintSchema(body.paintSchema);
      }
      if (Array.isArray(body.images) && body.images.length > 0) {
        data.images = body.images;
      }
      if (body.videoUrl !== undefined) {
        data.videoUrl = typeof body.videoUrl === "string" && body.videoUrl.trim() ? body.videoUrl.trim() : null;
      }
      if (existing.status === "REJECTED") {
        data.status = "PENDING";
        data.rejectionReason = null;
      }
    }

    const listing = await prisma.listing.update({
      where: { id },
      data,
    });

    return NextResponse.json({ listing });
  } catch (err) {
    console.error("[PATCH /api/listings/[id]]", err);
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
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.listing.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/listings/[id]]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
