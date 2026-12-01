import { describe, it, expect } from "vitest";
import { validateShopeeUrl, validateSubIds } from "@/lib/shopee-url";

describe("Shopee URL Allowlist & Security Validation", () => {
  it("accepts official shopee.co.th product URL and extracts shopId and itemId", () => {
    const res = validateShopeeUrl("https://shopee.co.th/ASUS-RTX-4060-i.123456.987654321");
    expect(res.valid).toBe(true);
    expect(res.shopId).toBe("123456");
    expect(res.itemId).toBe("987654321");
    expect(res.isShortLink).toBe(false);
  });

  it("accepts /product/{shopId}/{itemId} URL format", () => {
    const res = validateShopeeUrl("https://www.shopee.co.th/product/555111/999222");
    expect(res.valid).toBe(true);
    expect(res.shopId).toBe("555111");
    expect(res.itemId).toBe("999222");
  });

  it("accepts official Shopee short link domains (s.shopee.co.th, shope.ee)", () => {
    const res1 = validateShopeeUrl("https://s.shopee.co.th/3f9abcXYZ");
    const res2 = validateShopeeUrl("https://shope.ee/9z8y7x6w");
    expect(res1.valid).toBe(true);
    expect(res1.isShortLink).toBe(true);
    expect(res2.valid).toBe(true);
    expect(res2.isShortLink).toBe(true);
  });

  it("blocks non-Shopee domains to prevent Open Redirect and SSRF", () => {
    expect(validateShopeeUrl("https://evil.example.com/shopee.co.th").valid).toBe(false);
    expect(validateShopeeUrl("https://shopee.co.th.attacker.net/product/1/2").valid).toBe(false);
    expect(validateShopeeUrl("http://127.0.0.1:8080/admin").valid).toBe(false);
    expect(validateShopeeUrl("javascript:alert(1)").valid).toBe(false);
  });

  it("rejects non-HTTPS URLs and embedded credentials", () => {
    expect(validateShopeeUrl("http://shopee.co.th/product/1/2").valid).toBe(false);
    expect(validateShopeeUrl("https://user:pass@shopee.co.th/product/1/2").valid).toBe(false);
  });
});

describe("Shopee Sub ID Constraints", () => {
  it("accepts up to 5 valid alphanumeric Sub IDs", () => {
    const res = validateSubIds(["mscwebsite", "homepage", "laptop", "gpu", "pcbuilder"]);
    expect(res.valid).toBe(true);
    expect(res.sanitized).toHaveLength(5);
  });

  it("rejects more than 5 Sub IDs", () => {
    const res = validateSubIds(["a", "b", "c", "d", "e", "f"]);
    expect(res.valid).toBe(false);
  });

  it("rejects invalid characters in Sub IDs", () => {
    const res = validateSubIds(["valid_id", "bad id with spaces!"]);
    expect(res.valid).toBe(false);
  });
});
