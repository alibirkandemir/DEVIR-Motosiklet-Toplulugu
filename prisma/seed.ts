import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createDefaultPaintSchema } from "../src/lib/constants";

const prisma = new PrismaClient();

async function main() {
  console.log("[seed] Cleaning existing records...");
  await prisma.postComment.deleteMany();
  await prisma.postLike.deleteMany();
  await prisma.post.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.report.deleteMany();
  await prisma.message.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.user.deleteMany();

  const adminHash = await bcrypt.hash("Admin123!", 10);
  const userHash = await bcrypt.hash("User123!", 10);

  console.log("[seed] Creating riders...");
  const admin = await prisma.user.create({
    data: {
      fullName: "Sistem Yöneticisi",
      email: "admin@site.com",
      passwordHash: adminHash,
      phone: "0530 100 00 00",
      city: "İstanbul",
      bio: "DEVİR Motosiklet Topluluğu yöneticisi. Güvenli sürüşler!",
      bikeInfo: "2024 BMW R1250GS",
      ridingStyle: "Enduro / Adventure",
      latitude: 41.0422,
      longitude: 29.0093,
      locationLabel: "Beşiktaş Sahil, İstanbul",
      ridingStatus: "available",
      isLocationVisible: true,
      lastLocationAt: new Date(),
      role: "ADMIN",
      preferredLang: "tr",
    },
  });

  const ahmet = await prisma.user.create({
    data: {
      fullName: "Ahmet Yılmaz",
      email: "ahmet@site.com",
      passwordHash: userHash,
      phone: "0532 411 22 33",
      city: "İstanbul",
      bio: "Hafta sonu Şile ve Riva virajlarının müdavimi. İki teker üzerinde özgürlük.",
      bikeInfo: "2023 Yamaha YZF-R25",
      ridingStyle: "Supersport",
      latitude: 40.9909,
      longitude: 29.0293,
      locationLabel: "Kadıköy Moda Sahili, İstanbul",
      ridingStatus: "riding",
      isLocationVisible: true,
      lastLocationAt: new Date(Date.now() - 8 * 60 * 1000),
      role: "USER",
      preferredLang: "tr",
    },
  });

  const elif = await prisma.user.create({
    data: {
      fullName: "Elif Kaya",
      email: "elif@site.com",
      passwordHash: userHash,
      phone: "0535 622 44 55",
      city: "Ankara",
      bio: "Şehir içi günlük sürüş + hafta sonu Kızılcahamam rotaları. Kahve molasına her zaman varım.",
      bikeInfo: "2023 Bajaj Pulsar NS200",
      ridingStyle: "Naked",
      latitude: 39.9035,
      longitude: 32.8597,
      locationLabel: "Çankaya Tunalı, Ankara",
      ridingStatus: "break",
      isLocationVisible: true,
      lastLocationAt: new Date(Date.now() - 22 * 60 * 1000),
      role: "USER",
      preferredLang: "tr",
    },
  });

  const mert = await prisma.user.create({
    data: {
      fullName: "Mert Demir",
      email: "mert@site.com",
      passwordHash: userHash,
      phone: "0542 733 66 77",
      city: "İzmir",
      bio: "Urla — Çeşme — Karaburun viraj rotaları. Naked ve streetfighter tutkunu.",
      bikeInfo: "2022 Yamaha MT-07",
      ridingStyle: "Naked",
      latitude: 38.3229,
      longitude: 26.7647,
      locationLabel: "Urla İskele, İzmir",
      ridingStatus: "riding",
      isLocationVisible: true,
      lastLocationAt: new Date(Date.now() - 4 * 60 * 1000),
      role: "USER",
      preferredLang: "tr",
    },
  });

  const can = await prisma.user.create({
    data: {
      fullName: "Can Özkan",
      email: "can@site.com",
      passwordHash: userHash,
      phone: "0538 844 11 99",
      city: "Antalya",
      bio: "Akdeniz sahil şeridi ve Toros geçitleri. Uzun yol ve kamp ekipmanları.",
      bikeInfo: "2021 Kawasaki Z650",
      ridingStyle: "Touring",
      latitude: 36.8667,
      longitude: 30.6333,
      locationLabel: "Konyaaltı Sahili, Antalya",
      ridingStatus: "available",
      isLocationVisible: true,
      lastLocationAt: new Date(Date.now() - 15 * 60 * 1000),
      role: "USER",
      preferredLang: "tr",
    },
  });

  const motoClean = createDefaultPaintSchema();

  console.log("[seed] Creating 6 APPROVED + 1 PENDING motorcycle listings...");

  const listingsData = [
    {
      userId: mert.id,
      category: "MOTORCYCLE" as const,
      brand: "Yamaha",
      model: "MT-07",
      title: "2022 Yamaha MT-07 — Hatasız, Koruma Demirli & Quickshifter'lı",
      description:
        "Düşme, yatma, çizik yok. Kapalı garajda muhafaza edildi. Orijinal Yamaha koruma takozları, spor cam ve telefon tutucu fiyata dahildir.",
      price: 415000,
      year: 2022,
      km: 11400,
      engineCc: 689,
      horsepower: 73,
      fuelType: "gasoline",
      transmission: "manual",
      color: "blue",
      city: "İzmir",
      district: "Urla",
      paintSchema: { ...motoClean },
      images: ["/api/uploads/seed/yamaha-mt07.jpg"],
      status: "APPROVED" as const,
      isUrgent: false,
      isFeatured: true,
    },
    {
      userId: ahmet.id,
      category: "MOTORCYCLE" as const,
      brand: "Honda",
      model: "CBR250R",
      title: "2018 Honda CBR250R — Yeni Bakımlı, Başlangıç İçin İdeal",
      description:
        "Zincir dişli seti ve balatalar yeni değişti. Sol grenajda durduğu yerde devrilmeden dolayı boya vardır, şasi ve motor tamamen orijinaldir.",
      price: 168000,
      year: 2018,
      km: 29500,
      engineCc: 249,
      horsepower: 26,
      fuelType: "gasoline",
      transmission: "manual",
      color: "red",
      city: "İstanbul",
      district: "Beşiktaş",
      paintSchema: { ...motoClean, left_fairing: "painted" },
      images: ["/api/uploads/seed/honda-cbr250r.jpg"],
      status: "APPROVED" as const,
      isUrgent: true,
      isFeatured: false,
    },
    {
      userId: elif.id,
      category: "MOTORCYCLE" as const,
      brand: "Bajaj",
      model: "Pulsar NS200",
      title: "2023 Bajaj Pulsar NS200 UG ABS — Garantili & Hatasız",
      description:
        "Rodajı özenle yapılmış, yetkili servis bakımlı. Ekstra arka çanta demiri mevcut. Model yükselteceğim için satıyorum.",
      price: 142000,
      year: 2023,
      km: 8200,
      engineCc: 199,
      horsepower: 24,
      fuelType: "gasoline",
      transmission: "manual",
      color: "black",
      city: "Ankara",
      district: "Etimesgut",
      paintSchema: { ...motoClean },
      images: ["/api/uploads/seed/bajaj-pulsar-ns200.jpg"],
      status: "APPROVED" as const,
      isUrgent: false,
      isFeatured: false,
    },
    {
      userId: can.id,
      category: "MOTORCYCLE" as const,
      brand: "Kawasaki",
      model: "Z650",
      title: "2021 Kawasaki Z650 ABS — TFT Ekran & Özel Yeşil",
      description:
        "Lastikler Pirelli Diablo Rosso III (sıfır ayarında). Egzoz orijinaliyle değiştirilmiştir, tüm bakımları kayıtlıdır.",
      price: 379000,
      year: 2021,
      km: 16300,
      engineCc: 649,
      horsepower: 68,
      fuelType: "gasoline",
      transmission: "manual",
      color: "green",
      city: "Antalya",
      district: "Konyaaltı",
      paintSchema: { ...motoClean, exhaust: "replaced" },
      images: ["/api/uploads/seed/kawasaki-z650.jpg"],
      status: "APPROVED" as const,
      isUrgent: false,
      isFeatured: true,
    },
    {
      userId: ahmet.id,
      category: "MOTORCYCLE" as const,
      brand: "Yamaha",
      model: "R25",
      title: "2023 Yamaha YZF-R25 ABS — Sadece 6.400 KM",
      description:
        "Hafta sonu keyif amaçlı kullanıldı. Kazasız, boyasız, hasar kayıtsız. Tank pad ve koruma takozu mevcuttur.",
      price: 295000,
      year: 2023,
      km: 6400,
      engineCc: 249,
      horsepower: 36,
      fuelType: "gasoline",
      transmission: "manual",
      color: "navy",
      city: "Bursa",
      district: "Nilüfer",
      paintSchema: { ...motoClean },
      images: ["/api/uploads/seed/yamaha-r25.jpg"],
      status: "APPROVED" as const,
      isUrgent: true,
      isFeatured: true,
    },
    {
      userId: elif.id,
      category: "MOTORCYCLE" as const,
      brand: "Honda",
      model: "PCX 125",
      title: "2024 Honda PCX 125 — Sıfır Ayarında, Orijinal Çantalı",
      description:
        "Ev-iş arası kısa mesafe kullanıldı. 1000 km bakımı Honda yetkili servisinde yapıldı. Orijinal Honda topcase fiyata dahildir.",
      price: 159000,
      year: 2024,
      km: 2400,
      engineCc: 125,
      horsepower: 12,
      fuelType: "gasoline",
      transmission: "automatic",
      color: "white",
      city: "İstanbul",
      district: "Üsküdar",
      paintSchema: { ...motoClean },
      images: ["/api/uploads/seed/honda-pcx125.jpg"],
      status: "APPROVED" as const,
      isUrgent: false,
      isFeatured: false,
    },
    {
      userId: mert.id,
      category: "MOTORCYCLE" as const,
      brand: "KTM",
      model: "Duke 390",
      title: "2023 KTM Duke 390 — Quickshifter+ & Koruma Kafesli",
      description:
        "İkinci motosiklet olarak kullanıldı. Ön çamurlukta küçük lokal boya mevcut. Tüm bakımları Spormoto'da yapılmıştır.",
      price: 265000,
      year: 2023,
      km: 7900,
      engineCc: 373,
      horsepower: 44,
      fuelType: "gasoline",
      transmission: "manual",
      color: "orange",
      city: "İzmir",
      district: "Konak",
      paintSchema: { ...motoClean, front_fender: "local_painted" },
      images: ["/api/uploads/seed/ktm-duke390-pending.jpg"],
      status: "PENDING" as const,
      isUrgent: true,
      isFeatured: false,
    },
  ];

  const createdListings = [];
  for (const data of listingsData) {
    const item = await prisma.listing.create({ data });
    createdListings.push(item);
  }

  const mt07 = createdListings[0];
  const cbr250 = createdListings[1];
  const z650 = createdListings[3];

  console.log("[seed] Creating follows, social posts, likes, and comments...");

  await prisma.follow.createMany({
    data: [
      { followerId: ahmet.id, followingId: mert.id },
      { followerId: ahmet.id, followingId: elif.id },
      { followerId: elif.id, followingId: mert.id },
      { followerId: elif.id, followingId: ahmet.id },
      { followerId: mert.id, followingId: ahmet.id },
      { followerId: mert.id, followingId: can.id },
      { followerId: can.id, followingId: mert.id },
    ],
  });

  const post1 = await prisma.post.create({
    data: {
      userId: mert.id,
      content:
        "Sabah erken saatte Urla - Karaburun yoluna çıktık, asfalt tertemiz ve trafik sıfır! MT-07'nin torku viraj çıkışlarında hala yüzümü güldürüyor. Katılmak isteyen İzmirli sürücüler haritadan konumuma bakabilir.",
      imageUrl: "/api/uploads/seed/yamaha-mt07.jpg",
      bikeTag: "Yamaha MT-07",
      location: "Urla İskele, İzmir",
      latitude: 38.3229,
      longitude: 26.7647,
      createdAt: new Date(Date.now() - 45 * 60 * 1000),
    },
  });

  const post2 = await prisma.post.create({
    data: {
      userId: ahmet.id,
      content:
        "R25'in 6.000 km bakımını hallettik, zincir temizlendi yağlandı. Bu akşam Kadıköy'den Şile tarafına gün batımı sürüşü planlıyoruz, gelmek isteyen var mı?",
      imageUrl: "/api/uploads/seed/yamaha-r25.jpg",
      bikeTag: "Yamaha YZF-R25",
      location: "Kadıköy Moda, İstanbul",
      latitude: 40.9909,
      longitude: 29.0293,
      createdAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000),
    },
  });

  const post3 = await prisma.post.create({
    data: {
      userId: elif.id,
      content:
        "Ankara'da hava sonunda motor sürmeye uygun! Tunalı'da kahve molasındayım, birazdan Eymir tarafına doğru kısa bir tur atacağım. Herkese tekeri düz bassın!",
      imageUrl: "/api/uploads/seed/bajaj-pulsar-ns200.jpg",
      bikeTag: "Bajaj Pulsar NS200",
      location: "Çankaya Tunalı, Ankara",
      latitude: 39.9035,
      longitude: 32.8597,
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    },
  });

  const post4 = await prisma.post.create({
    data: {
      userId: can.id,
      content:
        "Yeni Diablo Rosso III lastiklerle ilk 200 km tamamlandı. Konyaaltı - Kemer arası yol tutuşu efsane oldu. Z650 için lastik arayanlara kesinlikle tavsiye ederim.",
      imageUrl: "/api/uploads/seed/kawasaki-z650.jpg",
      bikeTag: "Kawasaki Z650",
      location: "Konyaaltı, Antalya",
      latitude: 36.8667,
      longitude: 30.6333,
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    },
  });

  await prisma.postLike.createMany({
    data: [
      { postId: post1.id, userId: ahmet.id },
      { postId: post1.id, userId: elif.id },
      { postId: post1.id, userId: can.id },
      { postId: post2.id, userId: mert.id },
      { postId: post2.id, userId: elif.id },
      { postId: post3.id, userId: ahmet.id },
      { postId: post3.id, userId: mert.id },
      { postId: post4.id, userId: mert.id },
      { postId: post4.id, userId: ahmet.id },
    ],
  });

  await prisma.postComment.createMany({
    data: [
      {
        postId: post1.id,
        userId: ahmet.id,
        content: "Karaburun virajları efsanedir, tekerin düz bassın Mert!",
        createdAt: new Date(Date.now() - 30 * 60 * 1000),
      },
      {
        postId: post1.id,
        userId: can.id,
        content: "Hafta sonu İzmir'e gelirsem mutlaka beraber çıkalım.",
        createdAt: new Date(Date.now() - 18 * 60 * 1000),
      },
      {
        postId: post2.id,
        userId: elif.id,
        content: "İstanbul'da olsam kesin gelirdim, harika görünüyor!",
        createdAt: new Date(Date.now() - 90 * 60 * 1000),
      },
      {
        postId: post3.id,
        userId: mert.id,
        content: "Afiyet olsun Elif, güvenli sürüşler!",
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      },
    ],
  });

  console.log("[seed] Creating sample favorites, offers, messages, and report...");

  await prisma.favorite.createMany({
    data: [
      { userId: elif.id, listingId: cbr250.id },
      { userId: ahmet.id, listingId: mt07.id },
    ],
  });

  await prisma.offer.create({
    data: {
      listingId: cbr250.id,
      buyerId: elif.id,
      sellerId: ahmet.id,
      amount: 158000,
      note: "Merhaba Ahmet, nakit hazırım. Hafta sonu ustaya gösterip devri alabiliriz.",
      status: "PENDING",
    },
  });

  await prisma.offer.create({
    data: {
      listingId: mt07.id,
      buyerId: ahmet.id,
      sellerId: mert.id,
      amount: 390000,
      counterAmount: 405000,
      note: "390 bin TL bütçem var, İzmir'e gelip teslim alabilirim.",
      status: "COUNTERED",
    },
  });

  await prisma.message.create({
    data: {
      listingId: mt07.id,
      senderId: ahmet.id,
      receiverId: mert.id,
      content: "Selam Mert, MT-07'nin zincir dişli ve lastik durumu nasıl?",
      isRead: true,
    },
  });

  await prisma.message.create({
    data: {
      listingId: mt07.id,
      senderId: mert.id,
      receiverId: ahmet.id,
      content: "Selam Ahmet, lastikler Michelin Road 5 yeni takıldı, bakım faturaları duruyor.",
      isRead: false,
    },
  });

  await prisma.report.create({
    data: {
      listingId: z650.id,
      reporterId: ahmet.id,
      reason: "wrong_price",
      details: "İlan fiyatının piyasa ortalamasına göre kontrol edilmesini rica ederim.",
      status: "OPEN",
    },
  });

  console.log(
    `[seed] Done! Admin: ${admin.email} | Riders: ${ahmet.email}, ${elif.email}, ${mert.email}, ${can.email} | Motorcycle Listings: ${createdListings.length}`
  );
}

main()
  .catch((e) => {
    console.error("[seed] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
