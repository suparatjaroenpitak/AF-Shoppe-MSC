import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole, recordAuditLog } from "@/lib/rbac";
import { generateAffiliateLinkSchema } from "@/validators/schemas";
import { ShopeeAffiliateLinkService } from "@/modules/shopee/affiliate-link.service";
import { serializeJson } from "@/lib/serialize";

export async function GET() {
  const { errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  const links = await prisma.affiliateLink.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      product: { select: { id: true, name: true, slug: true } },
      campaign: { select: { id: true, code: true, name: true } },
      _count: { select: { clicks: true } },
    },
  });

  return NextResponse.json({ links: serializeJson(links) });
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = generateAffiliateLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid link input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const service = new ShopeeAffiliateLinkService();
    const result = await service.createOrGenerateLink({
      originUrl: parsed.data.originUrl,
      productId: parsed.data.productId,
      campaignCode: parsed.data.campaignCode,
      subIds: parsed.data.subIds,
      manualAffiliateUrl: parsed.data.manualAffiliateUrl || undefined,
    });

    await recordAuditLog({
      userId: session.user.id,
      action: "AFFILIATE_LINK_CREATE",
      entityType: "AffiliateLink",
      entityId: result.link.id,
      metadata: { source: result.link.source, productId: parsed.data.productId },
    });

    return NextResponse.json(serializeJson(result), { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to generate affiliate link" },
      { status: 400 }
    );
  }
}
