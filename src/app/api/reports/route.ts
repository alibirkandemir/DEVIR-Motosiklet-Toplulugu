import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const listingId = String(body.listingId || "");
    const reason = String(body.reason || "").trim();
    const details = body.details ? String(body.details).trim() : null;

    if (!listingId || !reason) {
      return NextResponse.json({ error: "Şikayet sebebi seçilmelidir." }, { status: 400 });
    }

    const report = await prisma.report.create({
      data: {
        listingId,
        reporterId: user.id,
        reason,
        details,
        status: "OPEN",
      },
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/reports]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
