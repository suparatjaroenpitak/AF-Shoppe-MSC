import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { ShopeeSignatureService } from "@/modules/shopee/signature.service";
import { ShopeeApiClient, ShopeeApiError } from "@/modules/shopee/api-client";
import { ShopeeProductService } from "@/modules/shopee/product.service";
import { generateShortLinkResponseSchema } from "@/modules/shopee/schemas";

describe("ShopeeSignatureService", () => {
  it("computes exact SHA256(AppId + Timestamp + Payload + Secret) header", () => {
    const appId = "12345678";
    const secret = "test_secret_key";
    const payload = '{"query":"{ productOfferV2(page:1,limit:1){ nodes { itemId } } }"}';
    const ts = 1700000000;

    const expectedSig = crypto
      .createHash("sha256")
      .update(`${appId}${ts}${payload}${secret}`, "utf8")
      .digest("hex");

    const signed = ShopeeSignatureService.sign(appId, secret, payload, ts);
    expect(signed.signature).toBe(expectedSig);
    expect(signed.authorization).toBe(
      `SHA256 Credential=${appId},Timestamp=${ts},Signature=${expectedSig}`
    );
  });

  it("throws when App ID or Secret is missing", () => {
    expect(() => ShopeeSignatureService.sign("", "secret", "{}")).toThrow();
    expect(() => ShopeeSignatureService.sign("appId", "", "{}")).toThrow();
  });
});

describe("ShopeeApiClient (Mock vs Disabled Production Mode)", () => {
  it("refuses live execution when SHOPEE_AFFILIATE_ENABLED is false", async () => {
    const client = new ShopeeApiClient();
    await expect(
      client.execute({
        operationName: "generateShortLink",
        query: "mutation { generateShortLink(input: { originUrl: \"https://shopee.co.th\" }) { shortLink } }",
        schema: generateShortLinkResponseSchema,
      })
    ).rejects.toThrow(ShopeeApiError);
  });

  it("validates mocked productOfferV2 responses via Zod without touching live quota", async () => {
    const mockClient = new ShopeeApiClient({
      mockHandler: <T>(operationName: string): T | null => {
        if (operationName === "productOfferV2") {
          return {
            productOfferV2: {
              nodes: [
                {
                  itemId: "99887766",
                  shopId: "112233",
                  productName: "Mock RTX 4070 Super 12GB",
                  price: "21900",
                  commissionRate: "0.035",
                  commission: "766.5",
                  productLink: "https://shopee.co.th/product/112233/99887766",
                  offerLink: "https://s.shopee.co.th/mockShortLink",
                },
              ],
              pageInfo: { page: 1, limit: 20, hasNextPage: false },
            },
          } as T;
        }
        return null;
      },
    });

    const productService = new ShopeeProductService(mockClient);
    const res = await productService.fetchProductOffers({ keyword: "RTX 4070" });
    expect(res.nodes).toHaveLength(1);
    expect(res.nodes[0]?.itemId).toBe("99887766");
    expect(res.hasNextPage).toBe(false);
  });
});
