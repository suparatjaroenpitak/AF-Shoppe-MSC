import { z } from "zod";

export const shopeePageInfoSchema = z.object({
  page: z.number().optional(),
  limit: z.number().optional(),
  hasNextPage: z.boolean().default(false),
  scrollId: z.string().nullable().optional(),
});

export const shopeeProductOfferNodeSchema = z.object({
  itemId: z.union([z.string(), z.number()]).transform(String),
  shopId: z.union([z.string(), z.number()]).transform(String),
  productName: z.string(),
  commissionRate: z.union([z.string(), z.number()]).nullable().optional(),
  sellerCommissionRate: z.union([z.string(), z.number()]).nullable().optional(),
  shopeeCommissionRate: z.union([z.string(), z.number()]).nullable().optional(),
  commission: z.union([z.string(), z.number()]).nullable().optional(),
  price: z.union([z.string(), z.number()]).nullable().optional(),
  priceMin: z.union([z.string(), z.number()]).nullable().optional(),
  priceMax: z.union([z.string(), z.number()]).nullable().optional(),
  sales: z.union([z.string(), z.number()]).nullable().optional(),
  ratingStar: z.union([z.string(), z.number()]).nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  shopName: z.string().nullable().optional(),
  productLink: z.string(),
  offerLink: z.string().nullable().optional(),
  periodStartTime: z.number().nullable().optional(),
  periodEndTime: z.number().nullable().optional(),
  productCatIds: z.array(z.number()).optional(),
});

export const productOfferV2ResponseSchema = z.object({
  productOfferV2: z.object({
    nodes: z.array(shopeeProductOfferNodeSchema).default([]),
    pageInfo: shopeePageInfoSchema.optional(),
  }),
});

export const shopeeOfferV2NodeSchema = z.object({
  commissionRate: z.union([z.string(), z.number()]).nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  offerLink: z.string(),
  originalLink: z.string().nullable().optional(),
  offerName: z.string(),
  offerType: z.number().nullable().optional(),
  categoryId: z.number().nullable().optional(),
  collectionId: z.number().nullable().optional(),
  periodStartTime: z.number().nullable().optional(),
  periodEndTime: z.number().nullable().optional(),
});

export const shopeeOfferV2ResponseSchema = z.object({
  shopeeOfferV2: z.object({
    nodes: z.array(shopeeOfferV2NodeSchema).default([]),
    pageInfo: shopeePageInfoSchema.optional(),
  }),
});

export const shopOfferV2NodeSchema = z.object({
  commissionRate: z.union([z.string(), z.number()]).nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  offerLink: z.string(),
  originalLink: z.string().nullable().optional(),
  shopId: z.union([z.string(), z.number()]).transform(String),
  shopName: z.string(),
  ratingStar: z.union([z.string(), z.number()]).nullable().optional(),
  shopType: z.array(z.number()).optional(),
  remainingBudget: z.number().nullable().optional(),
  periodStartTime: z.number().nullable().optional(),
  periodEndTime: z.number().nullable().optional(),
});

export const shopOfferV2ResponseSchema = z.object({
  shopOfferV2: z.object({
    nodes: z.array(shopOfferV2NodeSchema).default([]),
    pageInfo: shopeePageInfoSchema.optional(),
  }),
});

export const generateShortLinkResponseSchema = z.object({
  generateShortLink: z.object({
    shortLink: z.string().url(),
  }),
});

export const conversionReportNodeSchema = z.object({
  conversionId: z.union([z.string(), z.number()]).transform(String).optional(),
  orderId: z.union([z.string(), z.number()]).transform(String),
  itemId: z.union([z.string(), z.number()]).transform(String).nullable().optional(),
  conversionStatus: z.string().optional(),
  status: z.string().optional(),
  totalCommission: z.union([z.string(), z.number()]).nullable().optional(),
  commissionAmount: z.union([z.string(), z.number()]).nullable().optional(),
  netCommission: z.union([z.string(), z.number()]).nullable().optional(),
  orderAmount: z.union([z.string(), z.number()]).nullable().optional(),
  purchaseTime: z.number(),
  subIds: z.array(z.string()).nullable().optional(),
});

export const conversionReportResponseSchema = z.object({
  conversionReport: z.object({
    nodes: z.array(conversionReportNodeSchema).default([]),
    pageInfo: shopeePageInfoSchema.optional(),
  }),
});

export type ShopeeProductOfferNode = z.infer<typeof shopeeProductOfferNodeSchema>;
export type ShopeeOfferNode = z.infer<typeof shopeeOfferV2NodeSchema>;
export type ShopeeShopOfferNode = z.infer<typeof shopOfferV2NodeSchema>;
export type ShopeeConversionNode = z.infer<typeof conversionReportNodeSchema>;
