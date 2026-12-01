import React from "react";
import { prisma } from "@/lib/prisma";
import { ProductCatalogClient } from "@/components/catalog/product-catalog-client";

export default async function BestSellersPage() {
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, nameTh: true } }).catch(() => []),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }).catch(() => []),
  ]);
  return (
    <ProductCatalogClient
      title="สินค้าขายดี (Best Sellers)"
      subtitle="สินค้าคอมพิวเตอร์และอุปกรณ์ IT ยอดนิยม"
      presetFilter="bestSeller"
      categories={categories}
      brands={brands}
    />
  );
}
