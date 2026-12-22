import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getPaintSummary } from "@/lib/constants";
import { normalizePaintSchema } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";
    const idsParam = searchParams.get("ids");

    if (mine) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const listings = await prisma.listing.findMany({
        where: { userId: user.id },
        include: {
          user: { select: { id: true, fullName: true, city: true, avatarUrl: true, phone: true, createdAt: true } },
          offers: { where: { status: "ACCEPTED" }, select: { id: true, amount: true, status: true }, take: 1 },
          _count: { select: { favorites: true, offers: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ listings });
    }

    if (idsParam) {
      const ids = idsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 2);
      if (!ids.length) return NextResponse.json({ listings: [] });
      const listings = await prisma.listing.findMany({
        where: { id: { in: ids }, status: "APPROVED" },
        include: {
          user: { select: { id: true, fullName: true, city: true, avatarUrl: true, phone: true, createdAt: true } },
        },
      });
      // preserve requested order
      const ordered = ids.map((id) => listings.find((l) => l.id === id)).filter(Boolean);
      return NextResponse.json({ listings: ordered });
    }

    const where: Prisma.ListingWhereInput = {
      status: "APPROVED",
      user: { isBanned: false },
    };

    const q = searchParams.get("q")?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { brand: { contains: q } },
        { model: { contains: q } },
        { city: { contains: q } },
        { district: { contains: q } },
        { description: { contains: q } },
      ];
    }

    where.category = "MOTORCYCLE";

    const brand = searchParams.get("brand");
    if (brand) where.brand = brand;

    const model = searchParams.get("model");
    if (model) where.model = model;

    const fuelType = searchParams.get("fuelType");
    if (fuelType) where.fuelType = fuelType;

    const transmission = searchParams.get("transmission");
    if (transmission) where.transmission = transmission;

    const city = searchParams.get("city");
    if (city) where.city = city;

    const district = searchParams.get("district");
    if (district) where.district = district;

    if (searchParams.get("featured") === "true") where.isFeatured = true;
    if (searchParams.get("urgent") === "true") where.isUrgent = true;

    const numFilter = (minKey: string, maxKey: string) => {
      const min = searchParams.get(minKey);
      const max = searchParams.get(maxKey);
      const range: Prisma.IntFilter = {};
      if (min && !Number.isNaN(Number(min))) range.gte = Number(min);
      if (max && !Number.isNaN(Number(max))) range.lte = Number(max);
      return Object.keys(range).length ? range : undefined;
    };

    const priceRange = numFilter("minPrice", "maxPrice");
    if (priceRange) where.price = priceRange;

    const yearRange = numFilter("minYear", "maxYear");
    if (yearRange) where.year = yearRange;

    const kmRange = numFilter("minKm", "maxKm");
    if (kmRange) where.km = kmRange;

    const ccRange = numFilter("minCc", "maxCc");
    if (ccRange) where.engineCc = ccRange;

    const sort = searchParams.get("sort") || "newest";
    let orderBy: Prisma.ListingOrderByWithRelationInput[] = [
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ];
    if (sort === "price_asc") orderBy = [{ price: "asc" }];
    else if (sort === "price_desc") orderBy = [{ price: "desc" }];
    else if (sort === "km_asc") orderBy = [{ km: "asc" }];
    else if (sort === "year_desc") orderBy = [{ year: "desc" }];

    let listings = await prisma.listing.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            city: true,
            avatarUrl: true,
            createdAt: true,
          },
        },
        offers: { where: { status: "ACCEPTED" }, select: { id: true, amount: true, status: true }, take: 1 },
        _count: { select: { favorites: true } },
      },
      orderBy,
    });

    if (searchParams.get("paintFree") === "true") {
      listings = listings.filter((item) => {
        const schema = normalizePaintSchema(item.paintSchema);
        return getPaintSummary(schema).isPaintFree;
      });
    }

    return NextResponse.json({ listings });
  } catch (err) {
    console.error("[GET /api/listings]", err);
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
    const category = "MOTORCYCLE" as const;
    const brand = String(body.brand || "").trim();
    const model = String(body.model || "").trim();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const price = Number(body.price);
    const year = Number(body.year);
    const km = Number(body.km);
    const engineCc = Number(body.engineCc);
    const horsepower = Number(body.horsepower);
    const fuelType = String(body.fuelType || "gasoline");
    const transmission = String(body.transmission || "manual");
    const color = String(body.color || "white");
    const city = String(body.city || "").trim();
    const district = String(body.district || "").trim();
    const images = Array.isArray(body.images) ? body.images.filter((i: unknown) => typeof i === "string") : [];
    const videoUrl = typeof body.videoUrl === "string" && body.videoUrl.trim() ? body.videoUrl.trim() : null;
    const paintSchema = normalizePaintSchema(body.paintSchema);
    const isUrgent = Boolean(body.isUrgent);
    const isFeatured = Boolean(body.isFeatured);

    if (
      !brand ||
      !model ||
      !title ||
      !description ||
      !city ||
      !district ||
      !images.length ||
      Number.isNaN(price) ||
      price <= 0 ||
      Number.isNaN(year) ||
      Number.isNaN(km) ||
      Number.isNaN(engineCc) ||
      Number.isNaN(horsepower)
    ) {
      return NextResponse.json(
        { error: "Lütfen tüm zorunlu alanları ve en az bir fotoğrafı eksiksiz girin." },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.create({
      data: {
        userId: user.id,
        category,
        brand,
        model,
        title,
        description,
        price: Math.round(price),
        year: Math.round(year),
        km: Math.round(km),
        engineCc: Math.round(engineCc),
        horsepower: Math.round(horsepower),
        fuelType,
        transmission,
        color,
        city,
        district,
        paintSchema,
        images,
        videoUrl,
        status: "PENDING",
        isUrgent,
        isFeatured,
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/listings]", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
