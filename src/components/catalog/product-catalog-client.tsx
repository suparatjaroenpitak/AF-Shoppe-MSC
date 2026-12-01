"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, Search, RotateCcw } from "lucide-react";
import type { ProductCardDTO } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";

interface CategoryOption {
  slug: string;
  nameTh: string;
}

interface BrandOption {
  slug: string;
  name: string;
}

interface ProductCatalogClientProps {
  title: string;
  subtitle?: string;
  initialQuery?: string;
  lockedCategory?: string;
  presetFilter?: "flashSale" | "bestSeller" | "recommended" | "featured";
  categories: CategoryOption[];
  brands: BrandOption[];
}

export function ProductCatalogClient({
  title,
  subtitle,
  initialQuery = "",
  lockedCategory,
  presetFilter,
  categories,
  brands,
}: ProductCatalogClientProps) {
  const [q, setQ] = useState(initialQuery);
  const [category, setCategory] = useState(lockedCategory || "");
  const [brand, setBrand] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [socket, setSocket] = useState("");
  const [vram, setVram] = useState("");
  const [ram, setRam] = useState("");
  const [sort, setSort] = useState("relevance");
  const [page, setPage] = useState(1);

  const queryParams = new URLSearchParams();
  if (q.trim()) queryParams.set("q", q.trim());
  if (category) queryParams.set("category", category);
  if (brand) queryParams.set("brand", brand);
  if (minPrice) queryParams.set("minPrice", minPrice);
  if (maxPrice) queryParams.set("maxPrice", maxPrice);
  if (socket) queryParams.set("socket", socket);
  if (vram) queryParams.set("vram", vram);
  if (ram) queryParams.set("ram", ram);
  if (presetFilter) queryParams.set(presetFilter, "true");
  queryParams.set("sort", sort);
  queryParams.set("page", String(page));
  queryParams.set("limit", "24");

  const { data, isLoading, isError } = useQuery<{
    items: ProductCardDTO[];
    total: number;
    page: number;
    totalPages: number;
  }>({
    queryKey: ["products", queryParams.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/products?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to load products");
      return res.json();
    },
  });

  const resetFilters = () => {
    setQ("");
    if (!lockedCategory) setCategory("");
    setBrand("");
    setMinPrice("");
    setMaxPrice("");
    setSocket("");
    setVram("");
    setRam("");
    setSort("relevance");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            พบทั้งหมด <strong>{data?.total ?? 0}</strong> รายการ
          </span>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="เรียงลำดับสินค้า"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium"
          >
            <option value="relevance">ความเกี่ยวข้อง</option>
            <option value="price_asc">ราคาต่ำไปสูง</option>
            <option value="price_desc">ราคาสูงไปต่ำ</option>
            <option value="best_selling">ขายดี</option>
            <option value="rating">คะแนนรีวิว</option>
            <option value="discount">ส่วนลดสูงสุด</option>
            <option value="newest">สินค้าใหม่</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filter Sidebar */}
        <aside className="surface-card rounded-2xl p-5 h-fit space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-blue-500" />
              ตัวกรองสินค้า
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-slate-500 hover:text-blue-500 inline-flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              ล้างค่า
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">คำค้นหา</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="เช่น RTX 4060, Ryzen 5..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent py-2 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {!lockedCategory && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">หมวดหมู่</label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              >
                <option value="">ทุกหมวดหมู่</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameTh}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">ยี่ห้อ (Brand)</label>
            <select
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="">ทุกยี่ห้อ</option>
              {brands.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">ช่วงราคา (บาท)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="ต่ำสุด"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="สูงสุด"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500">Socket (เช่น AM5, LGA1700)</label>
              <input
                type="text"
                value={socket}
                onChange={(e) => {
                  setSocket(e.target.value);
                  setPage(1);
                }}
                placeholder="AM5 / AM4 / LGA1700"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500">RAM (เช่น 16GB, 32GB)</label>
              <input
                type="text"
                value={ram}
                onChange={(e) => {
                  setRam(e.target.value);
                  setPage(1);
                }}
                placeholder="16GB / 32GB"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500">VRAM (เช่น 8GB, 12GB)</label>
              <input
                type="text"
                value={vram}
                onChange={(e) => {
                  setVram(e.target.value);
                  setPage(1);
                }}
                placeholder="8GB / 12GB / 16GB"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-3 space-y-6">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="surface-card h-80 animate-pulse rounded-2xl bg-slate-200/40 dark:bg-slate-800/40"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="surface-card rounded-2xl p-10 text-center text-sm text-rose-500">
              ไม่สามารถโหลดรายการสินค้าได้ กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูลแล้วลองใหม่อีกครั้ง
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {data.items.map((product) => (
                  <ProductCard key={product.id} product={product} sourcePage="catalog" />
                ))}
              </div>
              {data.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ก่อนหน้า
                  </Button>
                  <span className="text-xs font-medium">
                    หน้า {data.page} / {data.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    ถัดไป
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="surface-card rounded-2xl p-12 text-center space-y-3">
              <p className="text-base font-semibold">ไม่พบสินค้าที่ตรงกับเงื่อนไข</p>
              <p className="text-xs text-slate-500">ลองปรับคำค้นหาหรือล้างตัวกรองเพื่อดูสินค้าทั้งหมด</p>
              <Button variant="outline" size="sm" onClick={resetFilters}>
                ล้างตัวกรองทั้งหมด
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
