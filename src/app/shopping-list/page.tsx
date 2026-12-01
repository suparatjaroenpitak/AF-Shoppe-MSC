"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag } from "lucide-react";
import { useMscStore } from "@/hooks/use-store";
import type { ProductCardDTO } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";

export default function ShoppingListPage() {
  const shoppingListIds = useMscStore((s) => s.shoppingListIds);

  const { data, isLoading } = useQuery<{ products: ProductCardDTO[] }>({
    queryKey: ["shopping-list", shoppingListIds.join(",")],
    enabled: shoppingListIds.length > 0,
    queryFn: async () => {
      const res = await fetch(
        `/api/products/compare?ids=${encodeURIComponent(shoppingListIds.join(","))}`
      );
      return res.json();
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-extrabold flex items-center gap-2">
        <ShoppingBag className="h-6 w-6 text-blue-500" />
        รายการที่ต้องการซื้อ (Shopping List)
      </h1>
      {shoppingListIds.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <p className="font-semibold">ยังไม่มีสินค้าในรายการที่ต้องการซื้อ</p>
          <Link href="/products">
            <Button>เลือกดูสินค้าทั้งหมด</Button>
          </Link>
        </div>
      ) : isLoading ? (
        <div className="surface-card h-64 animate-pulse rounded-2xl" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(data?.products ?? []).map((p) => (
            <ProductCard key={p.id} product={p} sourcePage="shopping_list" />
          ))}
        </div>
      )}
    </div>
  );
}
