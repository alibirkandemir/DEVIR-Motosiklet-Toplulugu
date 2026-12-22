import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MODEL_IMAGE_MAP = [
  { brand: "Yamaha", model: "MT-07", url: "/api/uploads/seed/yamaha-mt07.jpg" },
  { brand: "Honda", model: "CBR250R", url: "/api/uploads/seed/honda-cbr250r.jpg" },
  { brand: "Bajaj", model: "Pulsar NS200", url: "/api/uploads/seed/bajaj-pulsar-ns200.jpg" },
  { brand: "Kawasaki", model: "Z650", url: "/api/uploads/seed/kawasaki-z650.jpg" },
  { brand: "Yamaha", model: "R25", url: "/api/uploads/seed/yamaha-r25.jpg" },
  { brand: "Honda", model: "PCX 125", url: "/api/uploads/seed/honda-pcx125.jpg" },
  { brand: "KTM", model: "Duke 390", url: "/api/uploads/seed/ktm-duke390-pending.jpg" },
];

async function main() {
  const listings = await prisma.listing.findMany();
  let updated = 0;
  for (const item of listings) {
    const match = MODEL_IMAGE_MAP.find(
      (m) =>
        m.brand.toLowerCase() === item.brand.toLowerCase() &&
        m.model.toLowerCase() === item.model.toLowerCase()
    );
    if (match) {
      await prisma.listing.update({
        where: { id: item.id },
        data: { images: [match.url] },
      });
      updated += 1;
    }
  }
  console.log(`[update-images] Updated ${updated} MySQL listing records to real vehicle photographs.`);
}

main()
  .catch((err) => {
    console.error("[update-images] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
