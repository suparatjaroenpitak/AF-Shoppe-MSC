import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ProductCatalogClient } from "@/components/catalog/product-catalog-client";

export const metadata: Metadata = {
  title: "สินค้า IT และคอมพิวเตอร์ทั้งหมด",
  description: "ค้นหาและกรองสินค้าคอมพิวเตอร์ โน้ตบุ๊ก การ์ดจอ CPU มอนิเตอร์ และอุปกรณ์เกมมิ่ง พร้อมเช็กราคาผ่าน Shopee",
};

export const revalidate = 300;

export default async function ProductsPage() {
  let categories: Array<{ slug: string; nameTh: string }> = [];
  let brands: Array<{ slug: string; name: string }> = [];

  try {
    [categories, brands] = await Promise.all([
      prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, nameTh: true } }),
      prisma.brand.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
    ]);
  } catch {
    // Graceful render when DB is not yet migrated
  }

  return (
    <ProductCatalogClient
      title="สินค้า IT และคอมพิวเตอร์ทั้งหมด"
      subtitle="ค้นหา กรองสเปก และเปรียบเทียบราคาล่าสุดจากร้านค้าพันธมิตรบน Shopee"
      categories={categories}
      brands={brands}
    />
  );
}
