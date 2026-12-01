import crypto from "crypto";
import {
  AffiliateLinkSource,
  AffiliateLinkStatus,
  ProductAvailability,
  ProductDataSource,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/serialize";
import { validateShopeeUrl } from "@/lib/shopee-url";
import {
  manualProductImportSchema,
  type ManualProductImportInput,
} from "@/validators/schemas";

export interface ImportProductResult {
  productId: string;
  slug: string;
  status: "created" | "updated";
}

export class ManualImportService {
  /**
   * Imports or updates a single product from Admin Manual Form, CSV, or Excel.
   * Prevents duplicates via composite unique constraint (externalShopId, externalProductId).
   * Preserves authentic Shopee Affiliate URLs created in Shopee Affiliate Dashboard.
   */
  static async importSingleProduct(
    rawInput: ManualProductImportInput,
    source: ProductDataSource = ProductDataSource.MANUAL_IMPORT
  ): Promise<ImportProductResult> {
    const input = manualProductImportSchema.parse(rawInput);

    const parsedProductUrl = validateShopeeUrl(input.productUrl);
    if (!parsedProductUrl.valid || !parsedProductUrl.normalizedUrl) {
      throw new Error(parsedProductUrl.error || "Invalid Shopee Product URL");
    }

    const category = await prisma.category.findUnique({
      where: { slug: input.categorySlug },
    });
    if (!category) {
      throw new Error(`Category "${input.categorySlug}" does not exist`);
    }

    // Derive deterministic IDs from Shopee URL when available, otherwise stable URL hash
    const urlHash = crypto
      .createHash("sha256")
      .update(parsedProductUrl.normalizedUrl)
      .digest("hex")
      .slice(0, 12);

    const externalShopId =
      input.externalShopId?.trim() || parsedProductUrl.shopId || `MANUAL_SHOP_${urlHash.slice(0, 6)}`;
    const externalProductId =
      input.externalProductId?.trim() || parsedProductUrl.itemId || `MANUAL_ITEM_${urlHash}`;

    const shop = await prisma.shop.upsert({
      where: { externalShopId },
      update: { name: input.shopName },
      create: {
        externalShopId,
        name: input.shopName,
        slug: `${slugify(input.shopName)}-${externalShopId.slice(-6)}`,
      },
    });

    let brandId: string | null = null;
    if (input.brandName && input.brandName.trim().length > 0) {
      const bName = input.brandName.trim();
      const bSlug = slugify(bName);
      const brand = await prisma.brand.upsert({
        where: { slug: bSlug },
        update: {},
        create: { slug: bSlug, name: bName },
      });
      brandId = brand.id;
    }

    const existing = await prisma.product.findUnique({
      where: {
        externalShopId_externalProductId: {
          externalShopId,
          externalProductId,
        },
      },
    });

    const discountPercent =
      input.price && input.originalPrice && input.originalPrice > input.price
        ? Number((((input.originalPrice - input.price) / input.originalPrice) * 100).toFixed(2))
        : null;

    const estimatedCommission =
      input.price && input.commissionRate
        ? Number((input.price * input.commissionRate).toFixed(2))
        : null;

    const slug = existing
      ? existing.slug
      : `${slugify(input.name)}-${externalProductId.slice(-6).toLowerCase()}`;

    const product = await prisma.product.upsert({
      where: {
        externalShopId_externalProductId: {
          externalShopId,
          externalProductId,
        },
      },
      update: {
        name: input.name,
        nameEn: input.nameEn ?? undefined,
        shortDescription: input.shortDescription ?? undefined,
        description: input.description ?? undefined,
        productUrl: parsedProductUrl.normalizedUrl,
        primaryImageUrl: input.primaryImageUrl || undefined,
        price: input.price ?? null,
        priceMin: input.price ?? null,
        priceMax: input.price ?? null,
        originalPrice: input.originalPrice ?? null,
        discountPercent,
        commissionRate: input.commissionRate ?? null,
        estimatedCommission,
        warrantyInfo: input.warrantyInfo ?? undefined,
        pcPartSlot: input.pcPartSlot ?? undefined,
        isFeatured: input.isFeatured,
        isFlashSale: input.isFlashSale,
        isBestSeller: input.isBestSeller,
        isRecommended: input.isRecommended,
        categoryId: category.id,
        brandId,
        shopId: shop.id,
        availability: ProductAvailability.IN_STOCK,
        dataSource: source,
        isDemo: false,
        lastSyncedAt: new Date(),
      },
      create: {
        slug,
        externalProductId,
        externalShopId,
        name: input.name,
        nameEn: input.nameEn ?? null,
        shortDescription: input.shortDescription ?? null,
        description: input.description ?? null,
        productUrl: parsedProductUrl.normalizedUrl,
        primaryImageUrl: input.primaryImageUrl || null,
        price: input.price ?? null,
        priceMin: input.price ?? null,
        priceMax: input.price ?? null,
        originalPrice: input.originalPrice ?? null,
        discountPercent,
        commissionRate: input.commissionRate ?? null,
        estimatedCommission,
        warrantyInfo: input.warrantyInfo ?? null,
        pcPartSlot: input.pcPartSlot ?? null,
        isFeatured: input.isFeatured,
        isFlashSale: input.isFlashSale,
        isBestSeller: input.isBestSeller,
        isRecommended: input.isRecommended,
        categoryId: category.id,
        brandId,
        shopId: shop.id,
        availability: ProductAvailability.IN_STOCK,
        dataSource: source,
        isDemo: false,
        lastSyncedAt: new Date(),
      },
    });

    // Save verified Shopee Affiliate URL if supplied by admin
    if (input.affiliateUrl && input.affiliateUrl.trim().length > 0) {
      const parsedAff = validateShopeeUrl(input.affiliateUrl);
      if (!parsedAff.valid || !parsedAff.normalizedUrl) {
        throw new Error(parsedAff.error || "Invalid Shopee Affiliate URL");
      }

      await prisma.affiliateLink.updateMany({
        where: { productId: product.id, isPrimary: true },
        data: { isPrimary: false },
      });

      await prisma.affiliateLink.create({
        data: {
          productId: product.id,
          originUrl: parsedProductUrl.normalizedUrl,
          affiliateUrl: parsedAff.normalizedUrl,
          shortUrl: parsedAff.isShortLink ? parsedAff.normalizedUrl : null,
          subIds: input.subIds ?? [],
          status: AffiliateLinkStatus.ACTIVE,
          source: AffiliateLinkSource.SHOPEE_DASHBOARD,
          isPrimary: true,
          isVerified: true,
          verifiedAt: new Date(),
          lastCheckedAt: new Date(),
        },
      });
    }

    // Save specifications with source attribution
    for (const spec of input.specifications ?? []) {
      await prisma.productSpecification.upsert({
        where: { productId_specKey: { productId: product.id, specKey: spec.specKey } },
        update: {
          specLabel: spec.specLabel,
          specValue: spec.specValue,
          numericValue: spec.numericValue ?? null,
          unit: spec.unit ?? null,
          sourceNote: spec.sourceNote ?? "Admin Manual Entry",
        },
        create: {
          productId: product.id,
          specKey: spec.specKey,
          specLabel: spec.specLabel,
          specValue: spec.specValue,
          numericValue: spec.numericValue ?? null,
          unit: spec.unit ?? null,
          sourceNote: spec.sourceNote ?? "Admin Manual Entry",
        },
      });
    }

    // Record PriceHistory snapshot
    if (input.price !== null && input.price !== undefined) {
      await prisma.priceHistory.create({
        data: {
          productId: product.id,
          price: input.price,
          priceMin: input.price,
          priceMax: input.price,
        },
      });
    }

    return {
      productId: product.id,
      slug: product.slug,
      status: existing ? "updated" : "created",
    };
  }

  static async importBulk(
    rows: ManualProductImportInput[],
    source: ProductDataSource = ProductDataSource.CSV_IMPORT
  ) {
    const results: Array<{ index: number; success: boolean; productId?: string; status?: string; error?: string }> = [];
    let created = 0;
    let updated = 0;
    let failed = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row) continue;
      try {
        const res = await this.importSingleProduct(row, source);
        if (res.status === "created") created += 1;
        else updated += 1;
        results.push({ index: i + 1, success: true, productId: res.productId, status: res.status });
      } catch (err) {
        failed += 1;
        results.push({
          index: i + 1,
          success: false,
          error: (err as Error).message || "Import error",
        });
      }
    }

    return { total: rows.length, created, updated, failed, results };
  }
}
