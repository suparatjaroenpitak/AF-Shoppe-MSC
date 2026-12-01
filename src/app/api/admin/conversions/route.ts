import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole, recordAuditLog } from "@/lib/rbac";
import { conversionImportRowSchema } from "@/validators/schemas";
import { ShopeeConversionService } from "@/modules/shopee/conversion.service";
import { serializeJson } from "@/lib/serialize";

export async function GET() {
  const { errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  const conversions = await prisma.conversion.findMany({
    orderBy: { purchasedAt: "desc" },
    take: 100,
    include: {
      product: { select: { id: true, name: true, slug: true } },
      commission: true,
    },
  });

  return NextResponse.json({ conversions: serializeJson(conversions) });
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const rows = Array.isArray(body.rows) ? body.rows : [body];
    const service = new ShopeeConversionService();

    let imported = 0;
    const errors: Array<{ index: number; error: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const parsed = conversionImportRowSchema.safeParse(rows[i]);
      if (!parsed.success) {
        errors.push({ index: i + 1, error: parsed.error.message });
        continue;
      }

      const row = parsed.data;
      await service.upsertConversionRecord({
        externalConversionId: row.externalConversionId,
        externalOrderId: row.externalOrderId,
        externalItemId: row.externalItemId ?? null,
        orderAmount: row.orderAmount,
        commissionRate: row.commissionRate ?? null,
        estimatedCommission: row.estimatedCommission,
        status: row.status,
        purchasedAt: new Date(row.purchasedAt),
        subIds: row.subIds,
        shopeeClickCount: row.shopeeClickCount ?? null,
      });
      imported += 1;
    }

    await recordAuditLog({
      userId: session.user.id,
      action: "CONVERSION_REPORT_IMPORT",
      entityType: "Conversion",
      metadata: { imported, errorCount: errors.length },
    });

    return NextResponse.json({ imported, errors }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to import conversions" },
      { status: 400 }
    );
  }
}
