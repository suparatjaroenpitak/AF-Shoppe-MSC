"use client";

import React from "react";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/serialize";
import type { SerializedAffiliateLink } from "@/types/product";

interface BuyOnShopeeButtonProps {
  productId: string;
  affiliateLink: SerializedAffiliateLink | null;
  sourcePage?: string;
  subId?: string;
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Renders the primary Shopee Affiliate purchase button.
 * - Uses direct verified Shopee Affiliate URL as default (`rel="sponsored noopener noreferrer"`).
 * - Dispatches non-blocking click tracking via `navigator.sendBeacon` (or keepalive fetch).
 * - Automatically disables itself if no verified affiliate URL exists (never fabricates links).
 */
export function BuyOnShopeeButton({
  productId,
  affiliateLink,
  sourcePage = "storefront",
  subId,
  label = "ซื้อผ่าน Shopee",
  className,
  size = "md",
}: BuyOnShopeeButtonProps) {
  const isVerified = Boolean(
    affiliateLink &&
      affiliateLink.isVerified &&
      affiliateLink.status === "ACTIVE" &&
      affiliateLink.affiliateUrl
  );

  const handleClick = () => {
    if (!isVerified || !affiliateLink) return;
    const payload = JSON.stringify({
      productId,
      affiliateLinkId: affiliateLink.id,
      subId: subId || affiliateLink.subIds[0] || "mscwebsite",
      sourcePage,
    });

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/affiliate/click", blob);
      } else {
        fetch("/api/affiliate/click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Tracking failure must never block opening the Shopee affiliate URL
    }
  };

  const sizeClass =
    size === "sm"
      ? "h-8 px-3 text-xs"
      : size === "lg"
        ? "h-12 px-6 text-base"
        : "h-10 px-4 text-sm";

  if (!isVerified || !affiliateLink) {
    return (
      <button
        type="button"
        disabled
        title="สินค้านี้ยังไม่มี Shopee Affiliate URL ที่ผ่านการตรวจสอบ (แจ้ง Admin)"
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg bg-slate-300 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium cursor-not-allowed",
          sizeClass,
          className
        )}
      >
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span>รอลิงก์ Affiliate ยืนยัน</span>
      </button>
    );
  }

  return (
    <a
      href={affiliateLink.affiliateUrl}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={handleClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-md shadow-orange-500/20 transition-all",
        sizeClass,
        className
      )}
    >
      <span>{label}</span>
      <ExternalLink className="h-4 w-4 shrink-0" />
    </a>
  );
}
