import { ConversionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumberOrNull } from "@/lib/serialize";
import { ShopeeApiClient } from "./api-client";
import {
  conversionReportResponseSchema,
  type ShopeeConversionNode,
} from "./schemas";

const CONVERSION_REPORT_QUERY = `
  query ConversionReport(
    $purchaseTimeStart: Int64!
    $purchaseTimeEnd: Int64!
    $scrollId: String
    $limit: Int
  ) {
    conversionReport(
      purchaseTimeStart: $purchaseTimeStart
      purchaseTimeEnd: $purchaseTimeEnd
      scrollId: $scrollId
      limit: $limit
    ) {
      nodes {
        conversionId
        orderId
        itemId
        conversionStatus
        totalCommission
        orderAmount
        purchaseTime
        subIds
      }
      pageInfo {
        hasNextPage
        scrollId
      }
    }
  }
`;

export function mapShopeeConversionStatus(raw?: string | null): ConversionStatus {
  const normalized = (raw || "").toUpperCase();
  if (normalized.includes("PAID")) return ConversionStatus.PAID;
  if (normalized.includes("COMPLETE") || normalized.includes("APPROV")) {
    return ConversionStatus.APPROVED;
  }
  if (normalized.includes("CANCEL") || normalized.includes("REJECT") || normalized.includes("INVALID")) {
    return ConversionStatus.REJECTED;
  }
  return ConversionStatus.PENDING;
}

export class ShopeeConversionService {
  constructor(private readonly client: ShopeeApiClient = new ShopeeApiClient()) {}

  async fetchConversionReport(params: {
    purchaseTimeStart: number;
    purchaseTimeEnd: number;
    scrollId?: string;
    limit?: number;
  }): Promise<{
    nodes: ShopeeConversionNode[];
    hasNextPage: boolean;
    scrollId?: string | null;
  }> {
    const data = await this.client.execute({
      operationName: "conversionReport",
      query: CONVERSION_REPORT_QUERY,
      variables: {
        purchaseTimeStart: params.purchaseTimeStart,
        purchaseTimeEnd: params.purchaseTimeEnd,
        scrollId: params.scrollId,
        limit: Math.min(Math.max(params.limit ?? 100, 1), 500),
      },
      schema: conversionReportResponseSchema,
    });

    return {
      nodes: data.conversionReport.nodes,
      hasNextPage: data.conversionReport.pageInfo?.hasNextPage ?? false,
      scrollId: data.conversionReport.pageInfo?.scrollId,
    };
  }

  /**
   * Idempotently upserts a conversion and its linked commission record using `externalConversionId`
   * to prevent duplicate commission counting.
   */
  async upsertConversionRecord(input: {
    externalConversionId: string;
    externalOrderId: string;
    externalItemId?: string | null;
    orderAmount: number;
    commissionRate?: number | null;
    estimatedCommission: number;
    status: ConversionStatus;
    purchasedAt: Date;
    subIds?: string[];
    shopeeClickCount?: number | null;
    rawPayload?: unknown;
  }) {
    let productId: string | null = null;
    if (input.externalItemId) {
      const product = await prisma.product.findFirst({
        where: { externalProductId: input.externalItemId },
        select: { id: true },
      });
      productId = product?.id ?? null;
    }

    const conversion = await prisma.conversion.upsert({
      where: { externalConversionId: input.externalConversionId },
      update: {
        orderAmount: input.orderAmount,
        commissionRate: input.commissionRate ?? null,
        estimatedCommission: input.estimatedCommission,
        status: input.status,
        shopeeClickCount: input.shopeeClickCount ?? null,
        syncedAt: new Date(),
      },
      create: {
        externalConversionId: input.externalConversionId,
        externalOrderId: input.externalOrderId,
        externalItemId: input.externalItemId ?? null,
        productId,
        subIds: input.subIds ?? [],
        orderAmount: input.orderAmount,
        commissionRate: input.commissionRate ?? null,
        estimatedCommission: input.estimatedCommission,
        status: input.status,
        shopeeClickCount: input.shopeeClickCount ?? null,
        purchasedAt: input.purchasedAt,
        rawPayload: input.rawPayload ? JSON.parse(JSON.stringify(input.rawPayload)) : undefined,
      },
    });

    const now = new Date();
    const commission = await prisma.commission.upsert({
      where: { conversionId: conversion.id },
      update: {
        amount: input.estimatedCommission,
        status: input.status,
        approvedAt: input.status === ConversionStatus.APPROVED ? now : undefined,
        rejectedAt: input.status === ConversionStatus.REJECTED ? now : undefined,
        paidAt: input.status === ConversionStatus.PAID ? now : undefined,
      },
      create: {
        conversionId: conversion.id,
        amount: input.estimatedCommission,
        status: input.status,
        approvedAt: input.status === ConversionStatus.APPROVED ? now : null,
        rejectedAt: input.status === ConversionStatus.REJECTED ? now : null,
        paidAt: input.status === ConversionStatus.PAID ? now : null,
      },
    });

    return { conversion, commission };
  }

  async syncConversionsFromApi(purchaseTimeStart: number, purchaseTimeEnd: number) {
    let scrollId: string | undefined;
    let hasNextPage = true;
    let processed = 0;

    while (hasNextPage) {
      const page = await this.fetchConversionReport({
        purchaseTimeStart,
        purchaseTimeEnd,
        scrollId,
      });

      for (const node of page.nodes) {
        const externalConversionId =
          node.conversionId || `${node.orderId}_${node.itemId ?? "order"}`;
        const commissionVal =
          toNumberOrNull(node.totalCommission ?? node.commissionAmount ?? node.netCommission) ?? 0;
        const orderAmount = toNumberOrNull(node.orderAmount) ?? 0;

        await this.upsertConversionRecord({
          externalConversionId,
          externalOrderId: node.orderId,
          externalItemId: node.itemId ?? null,
          orderAmount,
          estimatedCommission: commissionVal,
          status: mapShopeeConversionStatus(node.conversionStatus ?? node.status),
          purchasedAt: new Date(node.purchaseTime * 1000),
          subIds: node.subIds ?? [],
          rawPayload: node,
        });
        processed += 1;
      }

      hasNextPage = page.hasNextPage && Boolean(page.scrollId);
      scrollId = page.scrollId ?? undefined;
    }

    return { processed };
  }
}
