import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

export default async function BrandsPage() {
  const brands = await prisma.brand
    .findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    })
    .catch(() => []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <h1 className="text-2xl md:text-3xl font-extrabold">แบรนด์สินค้า IT ทั้งหมด (Brand Directory)</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {brands.map((b) => (
          <Link
            key={b.id}
            href={`/products?brand=${b.slug}`}
            className="surface-card rounded-2xl p-5 text-center hover:border-blue-500 transition space-y-1"
          >
            <div className="text-base font-bold">{b.name}</div>
            <div className="text-xs text-slate-500">{b._count.products} สินค้า</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
