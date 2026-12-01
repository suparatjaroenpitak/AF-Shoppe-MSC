import { describe, it, expect } from "vitest";
import { hasRequiredRole } from "@/lib/roles";
import { manualProductImportSchema, conversionImportRowSchema } from "@/validators/schemas";
import { mapShopeeConversionStatus } from "@/modules/shopee/conversion.service";

describe("RBAC Permissions", () => {
  it("allows ADMIN and EDITOR for catalog operations, denies CUSTOMER", () => {
    expect(hasRequiredRole("ADMIN", ["ADMIN", "EDITOR"])).toBe(true);
    expect(hasRequiredRole("EDITOR", ["ADMIN", "EDITOR"])).toBe(true);
    expect(hasRequiredRole("CUSTOMER", ["ADMIN", "EDITOR"])).toBe(false);
    expect(hasRequiredRole(undefined, ["ADMIN"])).toBe(false);
  });
});

describe("Manual Product Import & Conversion Validation", () => {
  it("validates a proper manual product import payload", () => {
    const res = manualProductImportSchema.safeParse({
      name: "ASUS Dual RTX 4060 OC 8GB",
      categorySlug: "gpu",
      price: 10900,
      productUrl: "https://shopee.co.th/product/12345/67890",
      affiliateUrl: "https://s.shopee.co.th/abc12345",
    });
    expect(res.success).toBe(true);
  });

  it("rejects non-Shopee affiliate URL in manual import", () => {
    const res = manualProductImportSchema.safeParse({
      name: "ASUS Dual RTX 4060 OC 8GB",
      categorySlug: "gpu",
      productUrl: "https://shopee.co.th/product/12345/67890",
      affiliateUrl: "https://phishing.site/fake-link",
    });
    expect(res.success).toBe(false);
  });

  it("maps Shopee conversion statuses accurately", () => {
    expect(mapShopeeConversionStatus("COMPLETED")).toBe("APPROVED");
    expect(mapShopeeConversionStatus("CANCELLED")).toBe("REJECTED");
    expect(mapShopeeConversionStatus("PAID")).toBe("PAID");
    expect(mapShopeeConversionStatus("PENDING")).toBe("PENDING");
  });

  it("validates conversion report rows for deduplication import", () => {
    const parsed = conversionImportRowSchema.safeParse({
      externalConversionId: "CONV_9991",
      externalOrderId: "ORD_8881",
      orderAmount: 10900,
      estimatedCommission: 327,
      status: "APPROVED",
      purchasedAt: "2026-12-01T10:00:00Z",
    });
    expect(parsed.success).toBe(true);
  });
});
