import React from "react";
import Link from "next/link";
import {
  Cpu,
  Laptop,
  Monitor,
  Wrench,
  Zap,
  TrendingUp,
  Sparkles,
  ArrowRight,
  GitCompareArrows,
  BookOpen,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductRepository } from "@/repositories/product.repository";
import { ProductCard } from "@/components/product/product-card";
import { PC_BUILDER_BUDGETS } from "@/config/constants";
import { formatThb } from "@/lib/serialize";

export const revalidate = 300; // ISR every 5 minutes

async function getHomepageData() {
  try {
    const [categories, featured, flashSale, bestSellers, articles] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 12,
      }),
      ProductRepository.search({ featured: true, limit: 8 }),
      ProductRepository.search({ flashSale: true, limit: 4 }),
      ProductRepository.search({ bestSeller: true, limit: 4 }),
      prisma.article.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        take: 3,
      }),
    ]);
    return { categories, featured: featured.items, flashSale: flashSale.items, bestSellers: bestSellers.items, articles };
  } catch {
    return { categories: [], featured: [], flashSale: [], bestSellers: [], articles: [] };
  }
}

export default async function HomePage() {
  const { categories, featured, flashSale, bestSellers, articles } = await getHomepageData();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-14">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#132347] to-[#0B1120] border border-blue-500/25 p-8 md:p-12 text-white shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/15 border border-cyan-400/30 px-3.5 py-1 text-xs font-semibold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>MSC Computer Store • Official Shopee Affiliate IT Platform</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
            เลือกซื้อสินค้า IT และ{" "}
            <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              จัดสเปกคอมพิวเตอร์
            </span>{" "}
            พร้อมเช็กราคาล่าสุดบน Shopee
          </h1>
          <p className="text-sm md:text-base text-slate-300 leading-relaxed">
            เปรียบเทียบสเปกโน้ตบุ๊ก การ์ดจอ CPU และอุปกรณ์เกมมิ่ง ตรวจสอบความเข้ากันได้ของอะไหล่คอมพิวเตอร์แบบเรียลไทม์
            แล้วสั่งซื้ออย่างมั่นใจผ่านลิงก์ Shopee ที่ตรวจสอบแล้ว
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/pc-builder"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/30 transition"
            >
              <Wrench className="h-4 w-4" />
              <span>เริ่มจัดสเปกคอม (PC Builder)</span>
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-6 py-3 text-sm font-semibold text-white transition"
            >
              <span>ดูสินค้าทั้งหมด</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 px-5 py-3 text-sm font-semibold text-cyan-200 transition"
            >
              <GitCompareArrows className="h-4 w-4" />
              <span>เปรียบเทียบสเปก</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Cpu className="h-5 w-5 text-blue-500" />
            หมวดหมู่สินค้า IT
          </h2>
          <Link href="/products" className="text-xs font-semibold text-blue-500 hover:underline">
            ดูทั้งหมด →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="surface-card flex flex-col items-center justify-center gap-2 rounded-2xl p-4 text-center hover:border-blue-500/60 hover:bg-blue-600/5 transition"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/10 text-blue-500">
                {cat.slug.includes("notebook") ? (
                  <Laptop className="h-5 w-5" />
                ) : cat.slug.includes("monitor") ? (
                  <Monitor className="h-5 w-5" />
                ) : (
                  <Cpu className="h-5 w-5" />
                )}
              </div>
              <span className="text-xs font-semibold line-clamp-1">{cat.nameTh}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* PC Builder by Budget */}
      <section className="surface-card rounded-3xl p-6 md:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Wrench className="h-5 w-5 text-cyan-500" />
              จัดสเปกคอมพิวเตอร์ตามงบประมาณ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              เลือกงบประมาณที่ต้องการ ระบบช่วยตรวจสอบ Socket, DDR, ขนาดเคส และกำลังไฟ PSU อัตโนมัติ
            </p>
          </div>
          <Link
            href="/pc-builder"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-500 hover:underline"
          >
            กำหนดงบประมาณเอง →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {PC_BUILDER_BUDGETS.map((budget) => (
            <Link
              key={budget}
              href={`/pc-builder?budget=${budget}`}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 text-center hover:border-cyan-500 hover:text-cyan-500 transition"
            >
              <span className="block text-[10px] text-slate-500">งบประมาณ</span>
              <span className="text-sm font-bold">{formatThb(budget)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Flash Sale */}
      {flashSale.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2 text-orange-500">
              <Zap className="h-5 w-5" />
              Flash Sale & โปรโมชั่นแนะนำ
            </h2>
            <Link href="/flash-sale" className="text-xs font-semibold text-orange-500 hover:underline">
              ดูโปรโมชั่นทั้งหมด →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {flashSale.map((product) => (
              <ProductCard key={product.id} product={product} sourcePage="homepage_flash_sale" />
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-500" />
            สินค้าแนะนำจาก MSC Computer Store
          </h2>
          <Link href="/products" className="text-xs font-semibold text-blue-500 hover:underline">
            ดูสินค้าทั้งหมด →
          </Link>
        </div>
        {featured.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} sourcePage="homepage_featured" />
            ))}
          </div>
        ) : (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-slate-500">
            ยังไม่มีสินค้าในฐานข้อมูล — เข้าสู่{" "}
            <Link href="/admin/import" className="text-blue-500 font-semibold underline">
              Admin Manual Import
            </Link>{" "}
            หรือรันคำสั่ง Seed เพื่อเพิ่มสินค้า
          </div>
        )}
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              สินค้าขายดี
            </h2>
            <Link href="/best-sellers" className="text-xs font-semibold text-blue-500 hover:underline">
              ดูทั้งหมด →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} sourcePage="homepage_best_sellers" />
            ))}
          </div>
        </section>
      )}

      {/* IT Articles */}
      {articles.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-cyan-500" />
              บทความ IT & แนวทางเลือกซื้อคอมพิวเตอร์
            </h2>
            <Link href="/articles" className="text-xs font-semibold text-blue-500 hover:underline">
              อ่านทั้งหมด →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {articles.map((art) => (
              <Link
                key={art.id}
                href={`/articles/${art.slug}`}
                className="surface-card rounded-2xl p-5 hover:border-blue-500/60 transition space-y-2"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-500">
                  {art.category}
                </span>
                <h3 className="font-bold text-base line-clamp-2">{art.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3">
                  {art.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
