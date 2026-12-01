import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { serializeJson, toNumberOrNull } from "@/lib/serialize";
import type { ProductCardDTO } from "@/types/product";

export interface ProductSearchFilters {
  q?: string;
  category?: string;
  brand?: string;
  shop?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minSales?: number;
  slot?: string;
  cpu?: string;
  gpu?: string;
  ram?: string;
  storage?: string;
  screenSize?: string;
  refreshRate?: string;
  socket?: string;
  chipset?: string;
  vram?: string;
  psuWattage?: string;
  sort?: "relevance" | "price_asc" | "price_desc" | "best_selling" | "rating" | "discount" | "newest";
  page?: number;
  limit?: number;
  cursor?: string;
  featured?: boolean;
  flashSale?: boolean;
  bestSeller?: boolean;
  recommended?: boolean;
}

const PRODUCT_CARD_INCLUDE = {
  category: { select: { id: true, slug: true, nameTh: true, nameEn: true } },
  brand: { select: { id: true, slug: true, name: true } },
  shop: { select: { id: true, name: true, isOfficialMall: true } },
  affiliateLinks: {
    where: { isPrimary: true },
    orderBy: { updatedAt: "desc" as const },
    take: 1,
  },
  specifications: true,
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_CARD_INCLUDE;
}>;

export function mapProductToCardDTO(p: ProductWithRelations): ProductCardDTO {
  const link = p.affiliateLinks[0] ?? null;
  return serializeJson({
    id: p.id,
    slug: p.slug,
    externalProductId: p.externalProductId,
    externalShopId: p.externalShopId,
    name: p.name,
    nameEn: p.nameEn,
    shortDescription: p.shortDescription,
    primaryImageUrl: p.primaryImageUrl,
    productUrl: p.productUrl,
    price: toNumberOrNull(p.price),
    priceMin: toNumberOrNull(p.priceMin),
    priceMax: toNumberOrNull(p.priceMax),
    originalPrice: toNumberOrNull(p.originalPrice),
    discountPercent: toNumberOrNull(p.discountPercent),
    promotionLabel: p.promotionLabel,
    rating: toNumberOrNull(p.rating),
    reviewCount: p.reviewCount,
    salesCount: p.salesCount,
    warrantyInfo: p.warrantyInfo,
    commissionRate: toNumberOrNull(p.commissionRate),
    estimatedCommission: toNumberOrNull(p.estimatedCommission),
    availability: p.availability,
    isFeatured: p.isFeatured,
    isFlashSale: p.isFlashSale,
    isBestSeller: p.isBestSeller,
    isRecommended: p.isRecommended,
    isDemo: p.isDemo,
    pcPartSlot: p.pcPartSlot,
    lastSyncedAt: p.lastSyncedAt ? p.lastSyncedAt.toISOString() : null,
    category: p.category,
    brand: p.brand,
    shop: p.shop,
    primaryAffiliateLink: link
      ? {
          id: link.id,
          originUrl: link.originUrl,
          affiliateUrl: link.affiliateUrl,
          shortUrl: link.shortUrl,
          subIds: link.subIds,
          status: link.status,
          source: link.source,
          isPrimary: link.isPrimary,
          isVerified: link.isVerified,
        }
      : null,
    specifications: p.specifications.map((s) => ({
      id: s.id,
      specKey: s.specKey,
      specLabel: s.specLabel,
      specValue: s.specValue,
      numericValue: toNumberOrNull(s.numericValue),
      unit: s.unit,
      sourceNote: s.sourceNote,
    })),
  });
}

export class ProductRepository {
  static buildWhere(filters: ProductSearchFilters): Prisma.ProductWhereInput {
    const andConditions: Prisma.ProductWhereInput[] = [
      { isActive: true, deletedAt: null },
    ];

    if (filters.q && filters.q.trim().length > 0) {
      const term = filters.q.trim();
      andConditions.push({
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { nameEn: { contains: term, mode: "insensitive" } },
          { shortDescription: { contains: term, mode: "insensitive" } },
          { brand: { name: { contains: term, mode: "insensitive" } } },
          { category: { nameTh: { contains: term, mode: "insensitive" } } },
          { category: { nameEn: { contains: term, mode: "insensitive" } } },
          {
            specifications: {
              some: { specValue: { contains: term, mode: "insensitive" } },
            },
          },
        ],
      });
    }

    if (filters.category) {
      andConditions.push({ category: { slug: filters.category } });
    }
    if (filters.brand) {
      andConditions.push({ brand: { slug: filters.brand } });
    }
    if (filters.shop) {
      andConditions.push({ shop: { slug: filters.shop } });
    }
    if (filters.minPrice !== undefined) {
      andConditions.push({ price: { gte: filters.minPrice } });
    }
    if (filters.maxPrice !== undefined) {
      andConditions.push({ price: { lte: filters.maxPrice } });
    }
    if (filters.minRating !== undefined) {
      andConditions.push({ rating: { gte: filters.minRating } });
    }
    if (filters.minSales !== undefined) {
      andConditions.push({ salesCount: { gte: filters.minSales } });
    }
    if (filters.slot) {
      andConditions.push({ pcPartSlot: filters.slot as Prisma.EnumPcPartSlotNullableFilter["equals"] });
    }
    if (filters.featured) andConditions.push({ isFeatured: true });
    if (filters.flashSale) andConditions.push({ isFlashSale: true });
    if (filters.bestSeller) andConditions.push({ isBestSeller: true });
    if (filters.recommended) andConditions.push({ isRecommended: true });

    // Hardware specification filters
    const specFilters: Array<[string, string | undefined]> = [
      ["cpu", filters.cpu],
      ["gpu", filters.gpu],
      ["ram_gb", filters.ram],
      ["storage", filters.storage],
      ["screen_size", filters.screenSize],
      ["refresh_rate", filters.refreshRate],
      ["socket", filters.socket],
      ["chipset", filters.chipset],
      ["vram_gb", filters.vram],
      ["psu_wattage", filters.psuWattage],
    ];

    for (const [specKey, value] of specFilters) {
      if (value && value.trim().length > 0) {
        andConditions.push({
          specifications: {
            some: {
              specKey,
              specValue: { contains: value.trim(), mode: "insensitive" },
            },
          },
        });
      }
    }

    return { AND: andConditions };
  }

  static buildOrderBy(sort: ProductSearchFilters["sort"]): Prisma.ProductOrderByWithRelationInput[] {
    switch (sort) {
      case "price_asc":
        return [{ price: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }];
      case "price_desc":
        return [{ price: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
      case "best_selling":
        return [{ salesCount: { sort: "desc", nulls: "last" } }, { isBestSeller: "desc" }];
      case "rating":
        return [{ rating: { sort: "desc", nulls: "last" } }, { reviewCount: { sort: "desc", nulls: "last" } }];
      case "discount":
        return [{ discountPercent: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
      case "newest":
        return [{ createdAt: "desc" }];
      case "relevance":
      default:
        return [{ isFeatured: "desc" }, { isBestSeller: "desc" }, { createdAt: "desc" }];
    }
  }

  static async search(filters: ProductSearchFilters) {
    const page = Math.max(filters.page ?? 1, 1);
    const limit = Math.min(Math.max(filters.limit ?? 24, 1), 60);
    const where = this.buildWhere(filters);
    const orderBy = this.buildOrderBy(filters.sort);

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        include: PRODUCT_CARD_INCLUDE,
        take: limit,
        ...(filters.cursor
          ? { cursor: { id: filters.cursor }, skip: 1 }
          : { skip: (page - 1) * limit }),
      }),
    ]);

    const mapped = items.map(mapProductToCardDTO);
    const nextCursor = items.length === limit ? items[items.length - 1]?.id ?? null : null;

    return {
      items: mapped,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      nextCursor,
    };
  }

  static async findBySlug(slug: string) {
    const product = await prisma.product.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        ...PRODUCT_CARD_INCLUDE,
        images: { orderBy: { sortOrder: "asc" } },
        priceHistories: { orderBy: { recordedAt: "asc" }, take: 90 },
      },
    });
    if (!product) return null;
    return {
      ...mapProductToCardDTO(product),
      description: product.description,
      images: serializeJson(product.images),
      priceHistories: product.priceHistories.map((h) => ({
        id: h.id,
        price: toNumberOrNull(h.price),
        recordedAt: h.recordedAt.toISOString(),
      })),
    };
  }

  static async findByIds(ids: string[]): Promise<ProductCardDTO[]> {
    if (ids.length === 0) return [];
    const products = await prisma.product.findMany({
      where: { id: { in: ids.slice(0, 4) }, isActive: true, deletedAt: null },
      include: PRODUCT_CARD_INCLUDE,
    });
    return products.map(mapProductToCardDTO);
  }

  static async autocomplete(query: string, limit = 8) {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];
    const items = await prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { nameEn: { contains: trimmed, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        slug: true,
        name: true,
        price: true,
        category: { select: { nameTh: true, slug: true } },
      },
      take: limit,
      orderBy: [{ isFeatured: "desc" }, { salesCount: { sort: "desc", nulls: "last" } }],
    });
    return items.map((item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      price: toNumberOrNull(item.price),
      categoryName: item.category.nameTh,
      categorySlug: item.category.slug,
    }));
  }
}
