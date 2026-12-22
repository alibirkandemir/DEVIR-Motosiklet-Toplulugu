import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/ogg",
]);

const EXT_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/ogg": ".ogv",
};

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const files = formData.getAll("files").length
      ? formData.getAll("files")
      : formData.getAll("file");

    if (!files.length) {
      return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const urls: string[] = [];

    for (const item of files) {
      if (!(item instanceof File)) continue;
      const isImage = ALLOWED_IMAGE_TYPES.has(item.type);
      const isVideo = ALLOWED_VIDEO_TYPES.has(item.type);

      if (!isImage && !isVideo) {
        return NextResponse.json(
          { error: "Yalnızca görsel (JPG, PNG, WebP) veya video (MP4, WebM, MOV) dosyaları yüklenebilir." },
          { status: 400 }
        );
      }

      const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
      if (item.size > maxBytes) {
        return NextResponse.json(
          {
            error: isVideo
              ? "Video dosyası 50MB'dan büyük olamaz."
              : "Görsel dosyası 10MB'dan büyük olamaz.",
          },
          { status: 400 }
        );
      }

      const ext = EXT_MAP[item.type] || (isVideo ? ".mp4" : ".jpg");
      const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      const buffer = Buffer.from(await item.arrayBuffer());
      await fs.writeFile(path.join(uploadDir, fileName), buffer);
      urls.push(`/api/uploads/${fileName}`);
    }

    return NextResponse.json({ urls }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/upload]", err);
    return NextResponse.json({ error: "Yükleme hatası" }, { status: 500 });
  }
}
