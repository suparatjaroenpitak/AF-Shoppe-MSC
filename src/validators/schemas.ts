import { z } from "zod";
import { validateShopeeUrl, validateSubIds } from "@/lib/shopee-url";

export const shopeeUrlSchema = z.string().superRefine((val, ctx) => {
  const result = validateShopeeUrl(val);
  if (!result.valid) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: result.error || "Invalid Shopee URL",
    });
  }
});

export const subIdsSchema = z
  .array(z.string())
  .default([])
  .superRefine((vals, ctx) => {
    const result = validateSubIds(vals);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.error || "Invalid Sub IDs",
      });
    }
  });

export const productSpecInputSchema = z.object({
  specKey: z.string().min(1).max(64),
  specLabel: z.string().min(1).max(120),
  specValue: z.string().min(1).max(255),
  numericValue: z.coerce.number().nullable().optional(),
  unit: z.string().max(32).nullable().optional(),
  sourceNote: z.string().max(255).nullable().optional(),
});

export const manualProductImportSchema = z.object({
  name: z.string().min(3, "ชื่อสินค้าต้องมีอย่างน้อย 3 ตัวอักษร").max(300),
  nameEn: z.string().max(300).optional().nullable(),
  externalProductId: z.string().min(1).max(64).optional(),
  externalShopId: z.string().min(1).max(64).optional(),
  shopName: z.string().min(1).max(200).default("Shopee Partner Shop"),
  categorySlug: z.string().min(1, "กรุณาเลือกหมวดหมู่"),
  brandName: z.string().max(120).optional().nullable(),
  price: z.coerce.number().nonnegative().nullable().optional(),
  originalPrice: z.coerce.number().nonnegative().nullable().optional(),
  primaryImageUrl: z.string().url().optional().nullable().or(z.literal("")),
  productUrl: shopeeUrlSchema,
  affiliateUrl: shopeeUrlSchema.optional().or(z.literal("")),
  commissionRate: z.coerce.number().min(0).max(1).nullable().optional(),
  shortDescription: z.string().max(1000).optional().nullable(),
  description: z.string().max(10000).optional().nullable(),
  warrantyInfo: z.string().max(200).optional().nullable(),
  pcPartSlot: z
    .enum([
      "CPU",
      "MOTHERBOARD",
      "GPU",
      "RAM",
      "SSD",
      "HDD",
      "PSU",
      "CASE",
      "CPU_COOLER",
      "MONITOR",
      "KEYBOARD",
      "MOUSE",
    ])
    .nullable()
    .optional(),
  isFeatured: z.boolean().default(false),
  isFlashSale: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isRecommended: z.boolean().default(false),
  subIds: subIdsSchema.optional(),
  specifications: z.array(productSpecInputSchema).optional().default([]),
});

export type ManualProductImportInput = z.infer<typeof manualProductImportSchema>;

export const generateAffiliateLinkSchema = z.object({
  originUrl: shopeeUrlSchema,
  productId: z.string().optional(),
  campaignCode: z.string().max(64).optional(),
  subIds: subIdsSchema.optional().default([]),
  manualAffiliateUrl: shopeeUrlSchema.optional().or(z.literal("")),
});

export const clickTrackSchema = z.object({
  productId: z.string().min(1),
  affiliateLinkId: z.string().optional().nullable(),
  campaignId: z.string().optional().nullable(),
  subId: z.string().max(64).optional().nullable(),
  sourcePage: z.string().max(255).optional().nullable(),
});

export const productSearchQuerySchema = z.object({
  q: z.string().max(200).optional(),
  category: z.string().max(100).optional(),
  brand: z.string().max(100).optional(),
  shop: z.string().max(100).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  minSales: z.coerce.number().int().nonnegative().optional(),
  slot: z.string().max(32).optional(),
  cpu: z.string().max(100).optional(),
  gpu: z.string().max(100).optional(),
  ram: z.string().max(64).optional(),
  storage: z.string().max(64).optional(),
  screenSize: z.string().max(32).optional(),
  refreshRate: z.string().max(32).optional(),
  socket: z.string().max(64).optional(),
  chipset: z.string().max(64).optional(),
  vram: z.string().max(32).optional(),
  psuWattage: z.string().max(32).optional(),
  sort: z
    .enum([
      "relevance",
      "price_asc",
      "price_desc",
      "best_selling",
      "rating",
      "discount",
      "newest",
    ])
    .default("relevance"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
  cursor: z.string().optional(),
  featured: z.enum(["true", "false"]).optional(),
  flashSale: z.enum(["true", "false"]).optional(),
  bestSeller: z.enum(["true", "false"]).optional(),
  recommended: z.enum(["true", "false"]).optional(),
});

export const pcBuildSaveSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(1000).optional().nullable(),
  budgetTarget: z.coerce.number().positive().nullable().optional(),
  isPublic: z.boolean().default(true),
  items: z
    .array(
      z.object({
        slot: z.enum([
          "CPU",
          "MOTHERBOARD",
          "GPU",
          "RAM",
          "SSD",
          "HDD",
          "PSU",
          "CASE",
          "CPU_COOLER",
          "MONITOR",
          "KEYBOARD",
          "MOUSE",
        ]),
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(4).default(1),
      })
    )
    .min(1),
});

export const conversionImportRowSchema = z.object({
  externalConversionId: z.string().min(1),
  externalOrderId: z.string().min(1),
  externalItemId: z.string().optional().nullable(),
  orderAmount: z.coerce.number().nonnegative(),
  commissionRate: z.coerce.number().min(0).max(1).nullable().optional(),
  estimatedCommission: z.coerce.number().nonnegative(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "PAID"]).default("PENDING"),
  purchasedAt: z.string().or(z.date()),
  subIds: z.array(z.string()).optional().default([]),
  shopeeClickCount: z.coerce.number().int().nonnegative().nullable().optional(),
});
