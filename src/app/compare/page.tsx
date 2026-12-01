"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { GitCompareArrows, Trash2, Sparkles } from "lucide-react";
import { useMscStore } from "@/hooks/use-store";
import type { ProductCardDTO } from "@/types/product";
import { formatThb } from "@/lib/serialize";
import { BuyOnShopeeButton } from "@/components/product/buy-button";
import { Button } from "@/components/ui/button";

export default function ComparePage() {
  const compareIds = useMscStore((s) => s.compareIds);
  const toggleCompare = useMscStore((s) => s.toggleCompare);
  const clearCompare = useMscStore((s) => s.clearCompare);
  const [highlightDiffOnly, setHighlightDiffOnly] = useState(false);

  const { data, isLoading } = useQuery<{ products: ProductCardDTO[]; diffKeys: string[] }>({
    queryKey: ["compare", compareIds.join(",")],
    enabled: compareIds.length > 0,
    queryFn: async () => {
      const res = await fetch(`/api/products/compare?ids=${encodeURIComponent(compareIds.join(","))}`);
      if (!res.ok) throw new Error("Failed to compare products");
      return res.json();
    },
  });

  const products = data?.products ?? [];
  const diffKeys = new Set(data?.diffKeys ?? []);

  const allSpecKeys = Array.from(
    new Map(
      products.flatMap((p) => p.specifications.map((s) => [s.specKey, s.specLabel] as const))
    ).entries()
  );

  const visibleSpecKeys = highlightDiffOnly
    ? allSpecKeys.filter(([key]) => diffKeys.has(key))
    : allSpecKeys;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold flex items-center gap-2">
            <GitCompareArrows className="h-7 w-7 text-cyan-500" />
            เปรียบเทียบสินค้า (2–4 รายการ)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            เปรียบเทียบราคา สเปก CPU, GPU, RAM, SSD, VRAM คะแนนรีวิว และประกัน พร้อมไฮไลต์ข้อแตกต่าง
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={highlightDiffOnly}
              onChange={(e) => setHighlightDiffOnly(e.target.checked)}
              className="rounded border-slate-400"
            />
            <span>แสดงเฉพาะข้อแตกต่าง</span>
          </label>
          {compareIds.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearCompare}>
              <Trash2 className="h-3.5 w-3.5" />
              ล้างทั้งหมด
            </Button>
          )}
        </div>
      </div>

      {compareIds.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-4">
          <p className="text-base font-semibold">ยังไม่มีสินค้าในรายการเปรียบเทียบ</p>
          <p className="text-xs text-slate-500">
            กดปุ่มไอคอนเปรียบเทียบที่การ์ดสินค้า 2–4 รายการ เพื่อนำมาเทียบสเปกที่นี่
          </p>
          <Link href="/products">
            <Button>เลือกดูสินค้า IT</Button>
          </Link>
        </div>
      ) : isLoading ? (
        <div className="surface-card h-80 animate-pulse rounded-2xl" />
      ) : (
        <div className="surface-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[700px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="w-48 p-4 text-left text-xs uppercase tracking-wider text-slate-500">
                  คุณสมบัติ
                </th>
                {products.map((p) => (
                  <th key={p.id} className="p-4 text-left align-top">
                    <div className="space-y-2">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.id)}
                          className="text-xs text-slate-400 hover:text-rose-500"
                        >
                          นำออก ✕
                        </button>
                      </div>
                      <Link href={`/products/${p.slug}`} className="font-bold hover:text-blue-500 line-clamp-2">
                        {p.name}
                      </Link>
                      <div className="text-lg font-extrabold text-blue-600 dark:text-cyan-400">
                        {formatThb(p.price)}
                      </div>
                      <BuyOnShopeeButton
                        productId={p.id}
                        affiliateLink={p.primaryAffiliateLink}
                        sourcePage="compare_table"
                        size="sm"
                        className="w-full"
                      />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <tr>
                <td className="p-4 font-semibold text-slate-500">ยี่ห้อ (Brand)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 font-medium">{p.brand?.name ?? "ไม่มีข้อมูล"}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-500">คะแนนรีวิว</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4">
                    {p.rating !== null ? `${p.rating.toFixed(1)} / 5.0` : "ไม่มีข้อมูล"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-500">การรับประกัน</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4">{p.warrantyInfo || "ไม่มีข้อมูล"}</td>
                ))}
              </tr>
              {visibleSpecKeys.map(([specKey, specLabel]) => {
                const isDiff = diffKeys.has(specKey);
                return (
                  <tr
                    key={specKey}
                    className={isDiff ? "bg-cyan-500/10" : ""}
                  >
                    <td className="p-4 font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        {isDiff && <Sparkles className="h-3.5 w-3.5 text-cyan-500" />}
                        {specLabel}
                      </span>
                    </td>
                    {products.map((p) => {
                      const spec = p.specifications.find((s) => s.specKey === specKey);
                      return (
                        <td key={p.id} className="p-4 font-medium">
                          {spec?.specValue ?? "ไม่มีข้อมูล"}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
