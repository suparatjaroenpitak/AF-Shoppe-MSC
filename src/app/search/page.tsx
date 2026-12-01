import React from "react";
import { prisma } from "@/lib/prisma";
import { ProductCatalogClient } from "@/components/catalog/product-catalog-client";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, nameTh: true } }).catch(() => []),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }).catch(() => []),
  ]);

  return (
    <ProductCatalogClient
      title={q ? `ผลการค้นหา: "${q}"` : "ค้นหาสินค้า IT"}
      subtitle="ระบบค้นหาขั้นสูงพร้อมตัวกรองสเปกและช่วงราคา"
      initialQuery={q}
      categories={categories}
      brands={brands}
    />
  );
}
