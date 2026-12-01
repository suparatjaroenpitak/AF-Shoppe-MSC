import {
  AffiliateLinkSource,
  AffiliateLinkStatus,
  ProductAvailability,
  ProductDataSource,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { slugify, toNumberOrNull } from "@/lib/serialize";
import { validateShopeeUrl } from "@/lib/shopee-url";
import { ShopeeApiClient } from "./api-client";
import { ShopeeProductService } from "./product.service";
import type { ShopeeProductOfferNode } from "./schemas";

export class ShopeeSyncService {
  private readonly productService: ShopeeProductService;

  constructor(client: ShopeeApiClient = new ShopeeApiClient()) {
    this.productService = new ShopeeProductService(client);
  }

  /**
   * Imports or updates products from Shopee `productOfferV2` by keyword & target category.
   * Deduplicates strictly on composite unique constraint (externalShopId, externalProductId).
   * Missing fields from Shopee API remain NULL — never fabricated.
   */
  async syncProductsByKeyword(params: {
    keyword: string;
    categorySlug: string;
    maxPages?: number;
    limit?: number;
  }) {
    const category = await prisma.category.findUnique({
      where: { slug: params.categorySlug },
    });
    if (!category) {
      throw new Error(`Category "${params.categorySlug}" not found`);
    }

    const maxPages = params.maxPages ?? 2;
    let importedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    for (let page = 1; page <= maxPages; page++) {
      const result = await this.productService.fetchProductOffers({
        keyword: params.keyword,
        page,
        limit: params.limit ?? 20,
      });

      for (const node of result.nodes) {
        const outcome = await this.upsertProductNode(node, category.id);
        if (outcome === "created") importedCount += 1;
        else if (outcome === "updated") updatedCount += 1;
        else skippedCount += 1;
      }

      if (!result.hasNextPage) break;
    }

    return { importedCount, updatedCount, skippedCount };
  }

  async upsertProductNode(
    node: ShopeeProductOfferNode,
    categoryId: string
  ): Promise<"created" | "updated" | "skipped"> {
    const productUrlCheck = validateShopeeUrl(node.productLink);
    if (!productUrlCheck.valid || !productUrlCheck.normalizedUrl) {
      return "skipped";
    }

    const shopName = node.shopName?.trim() || `Shopee Shop ${node.shopId}`;
    const shop = await prisma.shop.upsert({
      where: { externalShopId: node.shopId },
      update: { name: shopName, lastSyncedAt: new Date() },
      create: {
        externalShopId: node.shopId,
        name: shopName,
        slug: `${slugify(shopName)}-${node.shopId.slice(-6)}`,
        lastSyncedAt: new Date(),
      },
    });

    const price = toNumberOrNull(node.price);
    const priceMin = toNumberOrNull(node.priceMin);
    const priceMax = toNumberOrNull(node.priceMax);
    const rating = toNumberOrNull(node.ratingStar);
    const salesCount = toNumberOrNull(node.sales);
    const commissionRate = toNumberOrNull(node.commissionRate);
    const estimatedCommission = toNumberOrNull(node.commission);

    const existing = await prisma.product.findUnique({
      where: {
        externalShopId_externalProductId: {
          externalShopId: node.shopId,
          externalProductId: node.itemId,
        },
      },
    });

    const uniqueSlug = existing
      ? existing.slug
      : `${slugify(node.productName)}-${node.itemId.slice(-6)}`;

    const saved = await prisma.product.upsert({
      where: {
        externalShopId_externalProductId: {
          externalShopId: node.shopId,
          externalProductId: node.itemId,
        },
      },
      update: {
        name: node.productName,
        productUrl: productUrlCheck.normalizedUrl,
        primaryImageUrl: node.imageUrl ?? undefined,
        price,
        priceMin,
        priceMax,
        rating,
        salesCount: salesCount !== null ? Math.round(salesCount) : null,
        commissionRate,
        estimatedCommission,
        promotionStartAt: node.periodStartTime ? new Date(node.periodStartTime * 1000) : null,
        promotionEndAt: node.periodEndTime ? new Date(node.periodEndTime * 1000) : null,
        availability: ProductAvailability.IN_STOCK,
        dataSource: ProductDataSource.SHOPEE_API,
        lastSyncedAt: new Date(),
      },
      create: {
        slug: uniqueSlug,
        externalProductId: node.itemId,
        externalShopId: node.shopId,
        name: node.productName,
        productUrl: productUrlCheck.normalizedUrl,
        primaryImageUrl: node.imageUrl ?? null,
        price,
        priceMin,
        priceMax,
        rating,
        salesCount: salesCount !== null ? Math.round(salesCount) : null,
        commissionRate,
        estimatedCommission,
        promotionStartAt: node.periodStartTime ? new Date(node.periodStartTime * 1000) : null,
        promotionEndAt: node.periodEndTime ? new Date(node.periodEndTime * 1000) : null,
        availability: ProductAvailability.IN_STOCK,
        dataSource: ProductDataSource.SHOPEE_API,
        categoryId,
        shopId: shop.id,
        lastSyncedAt: new Date(),
      },
    });

    // Save verified affiliate offerLink returned by Shopee API
    if (node.offerLink) {
      const offerCheck = validateShopeeUrl(node.offerLink);
      if (offerCheck.valid && offerCheck.normalizedUrl) {
        const existingLink = await prisma.affiliateLink.findFirst({
          where: { productId: saved.id, affiliateUrl: offerCheck.normalizedUrl },
        });
        if (!existingLink) {
          await prisma.affiliateLink.updateMany({
            where: { productId: saved.id, isPrimary: true },
            data: { isPrimary: false },
          });
          await prisma.affiliateLink.create({
            data: {
              productId: saved.id,
              originUrl: productUrlCheck.normalizedUrl,
              affiliateUrl: offerCheck.normalizedUrl,
              shortUrl: offerCheck.isShortLink ? offerCheck.normalizedUrl : null,
              status: AffiliateLinkStatus.ACTIVE,
              source: AffiliateLinkSource.SHOPEE_API,
              isPrimary: true,
              isVerified: true,
              verifiedAt: new Date(),
              lastCheckedAt: new Date(),
            },
          });
        }
      }
    }

    // Record PriceHistory snapshot if price changed or first sync
    if (price !== null) {
      const prevPrice = existing ? toNumberOrNull(existing.price) : null;
      if (prevPrice === null || prevPrice !== price) {
        await prisma.priceHistory.create({
          data: {
            productId: saved.id,
            price,
            priceMin,
            priceMax,
          },
        });
      }
    }

    return existing ? "updated" : "created";
  }
}
