import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [
      totalUsers,
      approvedListings,
      pendingListingsCount,
      openReportsCount,
      totalOffers,
      listings,
      reports,
      users,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.listing.count({ where: { status: "APPROVED" } }),
      prisma.listing.count({ where: { status: "PENDING" } }),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.offer.count(),
      prisma.listing.findMany({
        include: {
          user: { select: { id: true, fullName: true, email: true, phone: true, city: true } },
        },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      }),
      prisma.report.findMany({
        include: {
          listing: { select: { id: true, title: true, brand: true, model: true, status: true, price: true } },
          reporter: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          city: true,
          role: true,
          isBanned: true,
          createdAt: true,
          _count: { select: { listings: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        approvedListings,
        pendingListings: pendingListingsCount,
        openReports: openReportsCount,
        totalOffers,
      },
      listings,
      reports,
      users,
    });
  } catch (err) {
    console.error("[GET /api/admin/overview]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
