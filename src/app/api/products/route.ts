import { NextRequest, NextResponse } from "next/server";
import { ProductRepository } from "@/repositories/product.repository";
import { productSearchQuerySchema } from "@/validators/schemas";
import { requireApiRole, recordAuditLog } from "@/lib/rbac";
import { ManualImportService } from "@/services/manual-import.service";

export async function GET(request: NextRequest) {
  try {
    const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
    const parsed = productSearchQuerySchema.safeParse(sp);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid search parameters", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const q = parsed.data;
    const result = await ProductRepository.search({
      ...q,
      featured: q.featured === "true" ? true : undefined,
      flashSale: q.flashSale === "true" ? true : undefined,
      bestSeller: q.bestSeller === "true" ? true : undefined,
      recommended: q.recommended === "true" ? true : undefined,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("[GET /api/products]", err);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const res = await ManualImportService.importSingleProduct(body);

    await recordAuditLog({
      userId: session.user.id,
      action: res.status === "created" ? "PRODUCT_CREATE" : "PRODUCT_UPDATE",
      entityType: "Product",
      entityId: res.productId,
      metadata: { slug: res.slug },
    });

    return NextResponse.json(res, { status: res.status === "created" ? 201 : 200 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to import product" },
      { status: 400 }
    );
  }
}
