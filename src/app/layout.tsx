import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "MSC Computer Store — ร้านแนะนำสินค้า IT จัดสเปกคอม Shopee Affiliate",
    template: "%s | MSC Computer Store",
  },
  description:
    "ศูนย์รวมสินค้าคอมพิวเตอร์ โน้ตบุ๊ก Gaming การ์ดจอ CPU และอุปกรณ์ IT เปรียบเทียบสเปก จัดสเปกคอมพิวเตอร์ พร้อมเช็กราคาล่าสุดผ่าน Shopee Affiliate",
  openGraph: {
    type: "website",
    siteName: "MSC Computer Store",
    locale: "th_TH",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
