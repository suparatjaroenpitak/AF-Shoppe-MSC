import { NextRequest, NextResponse } from "next/server";
import { ProductRepository } from "@/repositories/product.repository";

export async function GET(request: NextRequest) {
  const rawIds = request.nextUrl.searchParams.get("ids") || "";
  const ids = rawIds
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 4);

  if (ids.length === 0) {
    return NextResponse.json({ products: [], diffKeys: [] });
  }

  try {
    const products = await ProductRepository.findByIds(ids);

    // Collect union of all specification keys and detect differences
    const specKeySet = new Set<string>();
    for (const p of products) {
      for (const s of p.specifications) {
        specKeySet.add(s.specKey);
      }
    }

    const diffKeys: string[] = [];
    for (const key of specKeySet) {
      const values = new Set(
        products.map((p) => p.specifications.find((s) => s.specKey === key)?.specValue ?? "ไม่มีข้อมูล")
      );
      if (values.size > 1) {
        diffKeys.push(key);
      }
    }

    return NextResponse.json({ products, diffKeys });
  } catch {
    return NextResponse.json({ error: "Failed to load comparison" }, { status: 500 });
  }
}
