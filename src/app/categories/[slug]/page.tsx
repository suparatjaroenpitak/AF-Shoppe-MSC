import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductCatalogClient } from "@/components/catalog/product-catalog-client";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } }).catch(() => null);
  if (!cat) return { title: "หมวดหมู่สินค้า" };
  return {
    title: `${cat.nameTh} (${cat.nameEn})`,
    description: `แนะนำ ${cat.nameTh} (${cat.nameEn}) เปรียบเทียบสเปกและเช็กราคาล่าสุดบน Shopee ที่ MSC Computer Store`,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, categories, brands] = await Promise.all([
    prisma.category.findUnique({ where: { slug } }).catch(() => null),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, nameTh: true } }).catch(() => []),
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }).catch(() => []),
  ]);

  if (!category) notFound();

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000" },
      { "@type": "ListItem", position: 2, name: category.nameTh },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductCatalogClient
        title={`${category.nameTh} (${category.nameEn})`}
        subtitle={category.description || `เปรียบเทียบสเปกและเช็กราคาล่าสุดหมวดหมู่ ${category.nameTh} ผ่าน Shopee`}
        lockedCategory={category.slug}
        categories={categories}
        brands={brands}
      />
    </>
  );
}
