"use client";

import React from "react";
import Link from "next/link";
import { Heart, GitCompareArrows, Share2, Star, Clock, Store, Cpu } from "lucide-react";
import type { ProductCardDTO } from "@/types/product";
import { formatThb } from "@/lib/serialize";
import { useMscStore } from "@/hooks/use-store";
import { Badge } from "@/components/ui/badge";
import { BuyOnShopeeButton } from "./buy-button";

interface ProductCardProps {
  product: ProductCardDTO;
  sourcePage?: string;
}

export function ProductCard({ product, sourcePage = "catalog" }: ProductCardProps) {
  const compareIds = useMscStore((s) => s.compareIds);
  const wishlistIds = useMscStore((s) => s.wishlistIds);
  const toggleCompare = useMscStore((s) => s.toggleCompare);
  const toggleWishlist = useMscStore((s) => s.toggleWishlist);
  const pushToast = useMscStore((s) => s.pushToast);

  const isCompared = compareIds.includes(product.id);
  const isWishlisted = wishlistIds.includes(product.id);

  const handleCopyShare = async () => {
    const shareUrl = `${window.location.origin}/products/${product.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast("คัดลอกลิงก์สินค้าแล้ว", "success");
    } catch {
      pushToast("ไม่สามารถคัดลอกลิงก์ได้", "error");
    }
  };

  return (
    <article className="surface-card group flex flex-col overflow-hidden rounded-2xl transition-all hover:border-blue-500/60 hover:shadow-lg hover:shadow-blue-500/10">
      {/* Product Thumbnail */}
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900/70 flex items-center justify-center"
      >
        {product.primaryImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.primaryImageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
            <Cpu className="h-12 w-12 text-blue-500/60" />
            <span className="text-xs font-medium">{product.category.nameTh}</span>
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {product.discountPercent && product.discountPercent > 0 ? (
            <Badge variant="orange">-{Math.round(product.discountPercent)}%</Badge>
          ) : null}
          {product.isFlashSale ? <Badge variant="danger">Flash Sale</Badge> : null}
          {product.isDemo ? <Badge variant="warning">Demo</Badge> : null}
        </div>

        {/* Quick Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            aria-label="เพิ่มรายการโปรด"
            className={`rounded-full p-2 backdrop-blur-md transition ${
              isWishlisted
                ? "bg-rose-500 text-white"
                : "bg-slate-900/60 text-white hover:bg-rose-500"
            }`}
          >
            <Heart className="h-4 w-4" fill={isWishlisted ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleCompare(product.id);
            }}
            aria-label="เปรียบเทียบสินค้า"
            className={`rounded-full p-2 backdrop-blur-md transition ${
              isCompared
                ? "bg-cyan-500 text-slate-950"
                : "bg-slate-900/60 text-white hover:bg-cyan-500 hover:text-slate-950"
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
          </button>
        </div>
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate font-medium text-blue-600 dark:text-cyan-400">
            {product.brand?.name || product.category.nameTh}
          </span>
          {product.rating !== null ? (
            <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
              <Star className="h-3.5 w-3.5 fill-amber-500" />
              {product.rating.toFixed(1)}
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">ไม่มีคะแนนรีวิว</span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mb-2 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug hover:text-blue-500 transition-colors"
        >
          {product.name}
        </Link>

        {/* Key Specs Preview */}
        {product.specifications.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {product.specifications.slice(0, 3).map((s) => (
              <span
                key={s.id}
                className="rounded-md bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300"
              >
                {s.specValue}
              </span>
            ))}
          </div>
        )}

        {/* Pricing */}
        <div className="mt-auto pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-blue-600 dark:text-cyan-400">
              {formatThb(product.price)}
            </span>
            {product.originalPrice && product.price && product.originalPrice > product.price ? (
              <span className="text-xs text-slate-400 line-through">
                {formatThb(product.originalPrice)}
              </span>
            ) : null}
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 truncate max-w-[60%]">
              <Store className="h-3 w-3 shrink-0" />
              <span className="truncate">{product.shop.name}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Clock className="h-3 w-3" />
              {product.lastSyncedAt
                ? new Date(product.lastSyncedAt).toLocaleDateString("th-TH", {
                    day: "numeric",
                    month: "short",
                  })
                : "ไม่มีข้อมูล"}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <BuyOnShopeeButton
              productId={product.id}
              affiliateLink={product.primaryAffiliateLink}
              sourcePage={sourcePage}
              size="sm"
              className="flex-1"
            />
            <button
              type="button"
              onClick={handleCopyShare}
              title="คัดลอกลิงก์ / แชร์สินค้า"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
