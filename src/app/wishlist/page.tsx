"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useMscStore } from "@/hooks/use-store";
import type { ProductCardDTO } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";

export default function WishlistPage() {
  const wishlistIds = useMscStore((s) => s.wishlistIds);

  const { data, isLoading } = useQuery<{ products: ProductCardDTO[] }>({
    queryKey: ["wishlist", wishlistIds.join(",")],
    enabled: wishlistIds.length > 0,
    queryFn: async () => {
      const res = await fetch(`/api/products/compare?ids=${encodeURIComponent(wishlistIds.join(","))}`);
      return res.json();
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-extrabold flex items-center gap-2">
        <Heart className="h-6 w-6 text-rose-500" />
        รายการโปรด (Wishlist)
      </h1>
      {wishlistIds.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <p className="font-semibold">ยังไม่มีสินค้าในรายการโปรด</p>
          <Link href="/products">
            <Button>เลือกดูสินค้าทั้งหมด</Button>
          </Link>
        </div>
      ) : isLoading ? (
        <div className="surface-card h-64 animate-pulse rounded-2xl" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(data?.products ?? []).map((p) => (
            <ProductCard key={p.id} product={p} sourcePage="wishlist" />
          ))}
        </div>
      )}
    </div>
  );
}
