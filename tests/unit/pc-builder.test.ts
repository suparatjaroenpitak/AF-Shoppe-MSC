import { describe, it, expect } from "vitest";
import { evaluatePcCompatibility } from "@/features/pc-builder/compatibility";
import type { ProductCardDTO } from "@/types/product";

function makePart(
  id: string,
  name: string,
  price: number,
  specs: Array<{ specKey: string; specLabel: string; specValue: string; numericValue?: number }>
): ProductCardDTO {
  return {
    id,
    slug: id,
    externalProductId: id,
    externalShopId: "shop1",
    name,
    nameEn: name,
    shortDescription: null,
    primaryImageUrl: null,
    productUrl: "https://shopee.co.th/product/1/1",
    price,
    priceMin: price,
    priceMax: price,
    originalPrice: null,
    discountPercent: null,
    promotionLabel: null,
    rating: null,
    reviewCount: null,
    salesCount: null,
    warrantyInfo: null,
    commissionRate: null,
    estimatedCommission: null,
    availability: "IN_STOCK",
    isFeatured: false,
    isFlashSale: false,
    isBestSeller: false,
    isRecommended: false,
    isDemo: true,
    pcPartSlot: null,
    lastSyncedAt: null,
    category: { id: "c1", slug: "cpu", nameTh: "CPU", nameEn: "CPU" },
    brand: null,
    shop: { id: "s1", name: "Demo", isOfficialMall: false },
    primaryAffiliateLink: null,
    specifications: specs.map((s, idx) => ({
      id: `sp-${idx}`,
      specKey: s.specKey,
      specLabel: s.specLabel,
      specValue: s.specValue,
      numericValue: s.numericValue ?? null,
      unit: null,
      sourceNote: null,
    })),
  };
}

describe("PC Builder Compatibility Engine", () => {
  it("returns COMPATIBLE when CPU, Motherboard, RAM, GPU, Case, and PSU all match", () => {
    const result = evaluatePcCompatibility({
      CPU: makePart("cpu1", "Ryzen 5 7600", 7290, [
        { specKey: "socket", specLabel: "Socket", specValue: "AM5" },
        { specKey: "tdp_watts", specLabel: "TDP", specValue: "65W", numericValue: 65 },
      ]),
      MOTHERBOARD: makePart("mb1", "MSI B650M", 5490, [
        { specKey: "socket", specLabel: "Socket", specValue: "AM5" },
        { specKey: "ram_type", specLabel: "RAM", specValue: "DDR5" },
        { specKey: "max_ram_gb", specLabel: "Max RAM", specValue: "192GB", numericValue: 192 },
        { specKey: "form_factor", specLabel: "Form Factor", specValue: "Micro-ATX" },
      ]),
      RAM: makePart("ram1", "Kingston 32GB DDR5", 3890, [
        { specKey: "ram_type", specLabel: "RAM", specValue: "DDR5" },
        { specKey: "ram_gb", specLabel: "Capacity", specValue: "32GB", numericValue: 32 },
      ]),
      GPU: makePart("gpu1", "ASUS RTX 4060", 10900, [
        { specKey: "tdp_watts", specLabel: "TDP", specValue: "115W", numericValue: 115 },
        { specKey: "gpu_length_mm", specLabel: "Length", specValue: "227mm", numericValue: 227 },
        { specKey: "power_connector", specLabel: "Connector", specValue: "1x 8-pin" },
      ]),
      CASE: makePart("case1", "NZXT H5 Flow", 3190, [
        { specKey: "supported_form_factors", specLabel: "Support", specValue: "ATX, Micro-ATX, Mini-ITX" },
        { specKey: "max_gpu_length_mm", specLabel: "Max GPU", specValue: "365mm", numericValue: 365 },
      ]),
      PSU: makePart("psu1", "Corsair 750W", 3590, [
        { specKey: "psu_wattage", specLabel: "Wattage", specValue: "750W", numericValue: 750 },
        { specKey: "power_connector", specLabel: "Connector", specValue: "3x 8-pin" },
      ]),
    });

    expect(result.overallStatus).toBe("COMPATIBLE");
    expect(result.totalPrice).toBe(34350);
    expect(result.estimatedWattage).toBeGreaterThan(200);
  });

  it("detects INCOMPATIBLE CPU/Motherboard socket mismatch and DDR mismatch", () => {
    const result = evaluatePcCompatibility({
      CPU: makePart("cpu-intel", "Intel i5-14400F", 6500, [
        { specKey: "socket", specLabel: "Socket", specValue: "LGA1700" },
      ]),
      MOTHERBOARD: makePart("mb-am5", "MSI B650M", 5490, [
        { specKey: "socket", specLabel: "Socket", specValue: "AM5" },
        { specKey: "ram_type", specLabel: "RAM", specValue: "DDR5" },
      ]),
      RAM: makePart("ram-ddr4", "DDR4 16GB", 1490, [
        { specKey: "ram_type", specLabel: "RAM", specValue: "DDR4" },
      ]),
    });

    expect(result.overallStatus).toBe("INCOMPATIBLE");
    expect(result.checks.some((c) => c.code === "CPU_MB_SOCKET" && c.level === "INCOMPATIBLE")).toBe(true);
    expect(result.checks.some((c) => c.code === "RAM_MB_TYPE" && c.level === "INCOMPATIBLE")).toBe(true);
  });

  it("reports UNKNOWN (Unknown Compatibility) when specifications are incomplete", () => {
    const result = evaluatePcCompatibility({
      CPU: makePart("cpu-nospec", "Unknown CPU", 5000, []),
      MOTHERBOARD: makePart("mb-nospec", "Unknown MB", 4000, []),
    });

    expect(result.overallStatus).toBe("UNKNOWN");
    expect(result.checks[0]?.level).toBe("UNKNOWN");
    expect(result.checks[0]?.message).toContain("Unknown Compatibility");
  });
});
