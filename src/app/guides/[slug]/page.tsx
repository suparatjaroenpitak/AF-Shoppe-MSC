import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductRepository } from "@/repositories/product.repository";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";

const GUIDES: Record<
  string,
  { title: string; description: string; intro: string; filter: { category?: string; maxPrice?: number } }
> = {
  "gaming-laptop-budget": {
    title: "โน้ตบุ๊ก Gaming ราคาประหยัด 2026",
    description: "แนะนำโน้ตบุ๊กเล่นเกมคุ้มค่า จอ 144Hz การ์ดจอ RTX พร้อมเช็กราคาล่าสุดบน Shopee",
    intro: "คัดเลือกโน้ตบุ๊ก Gaming ที่ให้เฟรมเรตลื่นไหลและระบบระบายความร้อนดีในงบประมาณคุ้มค่า",
    filter: { category: "gaming-notebook", maxPrice: 35000 },
  },
  "pc-20000-baht": {
    title: "คอมพิวเตอร์งบ 20,000 บาท สำหรับเล่นเกมและทำงาน",
    description: "แนวทางเลือกซื้ออะไหล่และจัดสเปกคอมงบ 20,000 บาท พร้อมตรวจสอบความเข้ากันได้",
    intro: "แนวทางจัดสเปกคอมพิวเตอร์งบ 20,000 บาท สามารถนำไปปรับแต่งต่อได้ทันทีใน MSC PC Builder",
    filter: { maxPrice: 20000 },
  },
  "gpu-for-gaming": {
    title: "การ์ดจอสำหรับเล่นเกม (Gaming GPU Guide)",
    description: "เปรียบเทียบการ์ดจอ RTX / RX เลือก VRAM และกำลังไฟ PSU ให้เหมาะกับความละเอียดจอ",
    intro: "เปรียบเทียบการ์ดจอรุ่นยอดนิยมสำหรับ Full HD และ QHD 1440p",
    filter: { category: "gpu" },
  },
  "coding-laptop": {
    title: "โน้ตบุ๊กสำหรับเขียนโปรแกรม (Developer Laptop)",
    description: "เลือกโน้ตบุ๊ก RAM 16GB–32GB SSD NVMe และ CPU มัลติคอร์สำหรับงานพัฒนาซอฟต์แวร์",
    intro: "แนะนำโน้ตบุ๊กสำหรับ Programmer, Docker, VS Code และงานพัฒนา Full-Stack",
    filter: { category: "notebook" },
  },
  "ai-workstation": {
    title: "คอมพิวเตอร์สำหรับงาน AI, Unity, Unreal Engine & Blender",
    description: "สเปกคอมพิวเตอร์ Workstation การ์ดจอ VRAM สูง และ RAM 32GB+ สำหรับงาน 3D และ AI",
    intro: "เน้นการ์ดจอ VRAM สูง, CPU หลายคอร์ และระบบระบายความร้อนที่เสถียรสำหรับงานหนัก",
    filter: {},
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = GUIDES[slug];
  if (!guide) return { title: "IT Buying Guide" };
  return { title: guide.title, description: guide.description };
}

export default async function GuideLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = GUIDES[slug];
  if (!guide) notFound();

  const result = await ProductRepository.search({ ...guide.filter, limit: 8 }).catch(() => ({
    items: [],
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="surface-card rounded-3xl p-8 space-y-4">
        <span className="text-xs font-bold uppercase tracking-wider text-cyan-500">
          MSC IT Buying Guide
        </span>
        <h1 className="text-2xl md:text-4xl font-extrabold">{guide.title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">{guide.intro}</p>
        <div className="flex gap-3">
          <Link href="/pc-builder">
            <Button>เปิด MSC PC Builder</Button>
          </Link>
          <Link href="/products">
            <Button variant="outline">ดูสินค้าทั้งหมด</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {result.items.map((p) => (
          <ProductCard key={p.id} product={p} sourcePage={`guide_${slug}`} />
        ))}
      </div>
    </div>
  );
}
