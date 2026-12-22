import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CompareBar } from "@/components/layout/CompareBar";

export const metadata: Metadata = {
  title: "DEVİR — Motosiklet Sosyal Ağı, Canlı Konum & İlan Platformu",
  description:
    "Motorcular için sosyal medya, canlı sürücü haritası, 3D boya şemalı motosiklet ilanları, profiller, gönderiler ve doğrudan teklifler.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CompareBar />
        </Providers>
      </body>
    </html>
  );
}
