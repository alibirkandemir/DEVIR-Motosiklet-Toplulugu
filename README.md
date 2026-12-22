# DEVİR — Motosiklet Sosyal Ağı, Canlı Sürücü Haritası & İlan Platformu

**DEVİR**, motosiklet sürücüleri için geliştirilmiş; **sosyal medya akışı**, **Google Maps tabanlı canlı sürücü haritası**, **acil durum (SOS) bildirim sistemi**, **sürücü profilleri / takipleşme** ve **3D interaktif boya şemalı motosiklet ilan pazarını** tek çatı altında birleştiren modern bir tam yığın (full-stack) web uygulamasıdır.

---

## Öne Çıkan Özellikler

### 1. Sosyal Akış (`/`)
- Fotoğraf, motosiklet etiketi ve GPS konum bilgisiyle gönderi paylaşımı.
- **Tüm Gönderiler** ve **Takip Ettiklerim** akış filtreleri.
- Gönderi beğenme, yorum yapma, yorum ve gönderi silme.
- Gönderilerdeki konum etiketine tıklayarak doğrudan **Google Maps**'te açma.
- Sağ panelde haritadaki aktif sürücüler ve öne çıkan satılık motosikletler.

### 2. Canlı Sürücü Haritası (`/map`)
- **Harita (Google Maps Roadmap)**, **Uydu (Hybrid)** ve **Gece (Dark)** katman seçenekleri.
- Fare tekerleğiyle imleç odaklı sokak seviyesine (`z=18`) kadar yakınlaştırma ve çift tıklama desteği.
- Cihazın gerçek konumunu alan **GPS Konumumu Paylaş** ve hareket ettikçe mavi nokta ile canlı güncelleyen **Canlı Takip** modu.
- Sürüş durumu seçimi: *Sürüşte, Sürüşe Müsait, Kahve Molasında, Garajda* ve görünürlük aç/kapa.
- Harita üzerinden mahalle/cadde veya sürücü arama, mesafe hesaplama (km) ve tek tıkla **Google Maps Yol Tarifi**.

### 3. Acil Durum (SOS) Sistemi
- Üst menüde ve harita sayfasında her an erişilebilen kırmızı **SOS** butonu.
- Aktive edildiğinde:
  - Cihazın güncel GPS konumu ve mahalle/sokak adı otomatik alınır.
  - Sürücünün haritadaki pini ve çemberi **kırmızı alarm** durumuna geçer ve listede en üste sabitlenir.
  - Akışta otomatik olarak *"🚨 ACİL DURUM (SOS)"* gönderisi, iletişim numarası ve tıklanabilir **Google Maps** bağlantısıyla paylaşılır.
- **Güvendeyim (Kapat)** butonuna basıldığında harita normale döner ve acil durum gönderisi otomatik olarak silinir.

### 4. Sürücü Ara & Profiller (`/search`, `/sellers/[id]`)
- İsim, motosiklet modeli, şehir ve sürüş tarzına göre anlık sürücü arama ve tek tıkla **Takip Et / Takip Ediliyor**.
- Sürücü profillerinde biyografi, garajdaki motosiklet, sürüş tarzı, takipçi/takip sayıları, **Gönderiler** ve **Satılık Motorlar** sekmeleri.
- **Panel → Profil & Garaj (`/dashboard`)** üzerinden şehir veya konum notu güncellendiğinde haritadaki konum koordinatları otomatik olarak senkronize edilir.

### 5. Motosiklet Pazarı & 3D Boya Şeması (`/marketplace`, `/listings/new`, `/compare`)
- Yalnızca bireysel sürücülere özel motosiklet ilanları (marka, model, yıl, km, motor hacmi, fiyat, il/ilçe, boyasız filtresi).
- **Three.js** destekli 360° **3D + 2D İnteraktif Motosiklet Boya/Değişen Şeması** (16 farklı motosiklet 3D `.glb` modeli).
- Çoklu fotoğraf ve motosiklet/egzoz sesi videosu yükleme.
- İlan içi doğrudan pazarlık teklifi (*Kabul / Red / Karşı Teklif*), sürücüyle mesajlaşma, WhatsApp bağlantısı, favoriler ve yan yana **2 Motosiklet Karşılaştırma**.
- **Yönetim Paneli (`/admin`):** İlan onay kuyruğu, şikayet yönetimi ve kullanıcı moderasyonu.
- **TR / EN** çoklu dil desteği ve **Koyu / Açık Tema**.

---

## Teknoloji Yığını

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Stil & İkonlar:** Tailwind CSS, Lucide React
- **Veritabanı & ORM:** MySQL, Prisma ORM 6
- **Kimlik Doğrulama:** JWT (`jose`) + `bcryptjs` (HTTP-only Cookie)
- **3D Görselleştirme:** Three.js (`GLTFLoader`, `DRACOLoader`, `OrbitControls`)
- **Harita & Konum:** Web Mercator XYZ Tile Motoru (Google Maps / CartoDB) + OpenStreetMap Nominatim Geocoding

---

## Proje Yapısı

```text
├── prisma/
│   ├── schema.prisma        # User, Listing, Post, PostLike, PostComment, Follow, Offer, Message, Report
│   ├── init-db.mjs          # MySQL veritabanını otomatik oluşturan betik
│   └── seed.ts              # Örnek sürücüler, konumlar, gönderiler ve motosiklet ilanları
├── public/
│   ├── devir-logo.png       # 512x512 uygulama logosu
│   ├── models/              # 3D motosiklet .glb modelleri
│   └── uploads/             # Yüklenen görsel/video ve seed medyaları
└── src/
    ├── app/
    │   ├── page.tsx         # Sosyal Akış (Ana Sayfa)
    │   ├── map/             # Canlı Sürücü Haritası
    │   ├── search/          # Sürücü Ara & Takipleş
    │   ├── marketplace/     # Motosiklet Pazarı
    │   ├── listings/        # İlan Detay, Yeni İlan, Düzenleme
    │   ├── compare/         # Yan Yana Motosiklet Karşılaştırma
    │   ├── sellers/[id]/    # Sürücü Profili
    │   ├── dashboard/       # Sürücü Paneli (İlanlar, Favoriler, Mesajlar, Teklifler, Profil)
    │   ├── admin/           # Yönetim Paneli
    │   └── api/             # REST API rotaları (auth, posts, riders, emergency, listings, offers, messages...)
    ├── components/          # UI bileşenleri (social, map, listings, paint, wizard, layout)
    ├── contexts/            # Auth, Theme, I18n, Compare context'leri
    ├── lib/                 # Prisma, auth, sabitler, 3D model çözümleyici ve yardımcı fonksiyonlar
    └── locales/             # TR ve EN dil sözlükleri
```

---

## Kurulum ve Çalıştırma

### Gereksinimler
- Node.js 18+
- MySQL (XAMPP, WAMP, Laragon veya yerel MySQL Server)

### Adımlar

1. **Bağımlılıkları yükleyin:**
   ```bash
   npm install
   ```

2. **`.env` dosyasını kontrol edin:**
   ```env
   DATABASE_URL="mysql://root:@127.0.0.1:3306/devir_moto_db"
   JWT_SECRET="guvenli-gizli-anahtar"
   ```

3. **MySQL sunucusunu başlatın** (örneğin XAMPP Control Panel → MySQL → Start).

4. **Veritabanı tablolarını oluşturun ve örnek verileri yükleyin:**
   ```bash
   npm run db:push
   npm run db:seed
   ```
   *(Windows PowerShell'de script kısıtlaması varsa `npm` yerine `npm.cmd` kullanın.)*

5. **Geliştirme sunucusunu başlatın:**
   ```bash
   npm run dev
   ```
   Uygulama varsayılan olarak **http://localhost:3000** adresinde açılır.

---

## Demo Hesaplar

| Rol / Sürücü | E-posta | Şifre |
|---|---|---|
| **Admin** (Sistem Yöneticisi) | `admin@site.com` | `Admin123!` |
| **Ahmet Yılmaz** (İstanbul — Yamaha YZF-R25) | `ahmet@site.com` | `User123!` |
| **Elif Kaya** (Ankara — Bajaj Pulsar NS200) | `elif@site.com` | `User123!` |
| **Mert Demir** (İzmir — Yamaha MT-07) | `mert@site.com` | `User123!` |
| **Can Özkan** (Antalya — Kawasaki Z650) | `can@site.com` | `User123!` |
