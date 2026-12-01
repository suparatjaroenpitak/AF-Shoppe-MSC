export type Locale = "th" | "en";

export interface SerializedSpec {
  id: string;
  specKey: string;
  specLabel: string;
  specValue: string;
  numericValue: number | null;
  unit: string | null;
  sourceNote: string | null;
}

export interface SerializedAffiliateLink {
  id: string;
  originUrl: string;
  affiliateUrl: string;
  shortUrl: string | null;
  subIds: string[];
  status: "ACTIVE" | "PENDING_VERIFICATION" | "INVALID" | "DISABLED";
  source: "SHOPEE_API" | "SHOPEE_DASHBOARD" | "MANUAL";
  isPrimary: boolean;
  isVerified: boolean;
}

export interface ProductCardDTO {
  id: string;
  slug: string;
  externalProductId: string;
  externalShopId: string;
  name: string;
  nameEn: string | null;
  shortDescription: string | null;
  primaryImageUrl: string | null;
  productUrl: string;
  price: number | null;
  priceMin: number | null;
  priceMax: number | null;
  originalPrice: number | null;
  discountPercent: number | null;
  promotionLabel: string | null;
  rating: number | null;
  reviewCount: number | null;
  salesCount: number | null;
  warrantyInfo: string | null;
  commissionRate: number | null;
  estimatedCommission: number | null;
  availability: string;
  isFeatured: boolean;
  isFlashSale: boolean;
  isBestSeller: boolean;
  isRecommended: boolean;
  isDemo: boolean;
  pcPartSlot: string | null;
  lastSyncedAt: string | null;
  category: {
    id: string;
    slug: string;
    nameTh: string;
    nameEn: string;
  };
  brand: {
    id: string;
    slug: string;
    name: string;
  } | null;
  shop: {
    id: string;
    name: string;
    isOfficialMall: boolean;
  };
  primaryAffiliateLink: SerializedAffiliateLink | null;
  specifications: SerializedSpec[];
}
