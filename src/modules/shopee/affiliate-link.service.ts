import QRCode from "qrcode";
import { AffiliateLinkSource, AffiliateLinkStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { validateShopeeUrl, validateSubIds } from "@/lib/shopee-url";
import { ShopeeApiClient } from "./api-client";
import { generateShortLinkResponseSchema } from "./schemas";

const GENERATE_SHORT_LINK_MUTATION = `
  mutation GenerateShortLink($originUrl: String!, $subIds: [String!]) {
    generateShortLink(input: { originUrl: $originUrl, subIds: $subIds }) {
      shortLink
    }
  }
`;

export interface CreateAffiliateLinkInput {
  originUrl: string;
  productId?: string;
  campaignCode?: string;
  subIds?: string[];
  manualAffiliateUrl?: string;
}

export class ShopeeAffiliateLinkService {
  constructor(private readonly client: ShopeeApiClient = new ShopeeApiClient()) {}

  /**
   * Generates a real Shopee Affiliate Short Link via official `generateShortLink` API,
   * OR accepts an authentic affiliate URL created directly in the Shopee Affiliate Dashboard.
   * Never fabricates tracking parameters or modifies Shopee-returned URLs.
   */
  async createOrGenerateLink(input: CreateAffiliateLinkInput) {
    const originCheck = validateShopeeUrl(input.originUrl);
    if (!originCheck.valid || !originCheck.normalizedUrl) {
      throw new Error(originCheck.error || "Invalid Shopee origin URL");
    }

    const subIdCheck = validateSubIds(input.subIds ?? []);
    if (!subIdCheck.valid) {
      throw new Error(subIdCheck.error || "Invalid Sub IDs");
    }

    let affiliateUrl: string;
    let shortUrl: string | null = null;
    let source: AffiliateLinkSource;
    let isVerified = false;

    if (input.manualAffiliateUrl && input.manualAffiliateUrl.trim().length > 0) {
      const manualCheck = validateShopeeUrl(input.manualAffiliateUrl);
      if (!manualCheck.valid || !manualCheck.normalizedUrl) {
        throw new Error(manualCheck.error || "Invalid manual Shopee Affiliate URL");
      }
      // Preserve exact URL from Shopee Affiliate Dashboard without tampering
      affiliateUrl = manualCheck.normalizedUrl;
      shortUrl = manualCheck.isShortLink ? manualCheck.normalizedUrl : null;
      source = AffiliateLinkSource.SHOPEE_DASHBOARD;
      isVerified = true;
    } else if (this.client.isLiveEnabled() || this.client.isMockMode()) {
      const result = await this.client.execute({
        operationName: "generateShortLink",
        query: GENERATE_SHORT_LINK_MUTATION,
        variables: {
          originUrl: originCheck.normalizedUrl,
          subIds: subIdCheck.sanitized,
        },
        schema: generateShortLinkResponseSchema,
      });

      const returnedCheck = validateShopeeUrl(result.generateShortLink.shortLink);
      if (!returnedCheck.valid) {
        throw new Error("Shopee API returned a URL outside the official Shopee domain allowlist");
      }

      affiliateUrl = result.generateShortLink.shortLink;
      shortUrl = result.generateShortLink.shortLink;
      source = AffiliateLinkSource.SHOPEE_API;
      isVerified = true;
    } else {
      throw new Error(
        "Shopee Affiliate API is not enabled. Please paste an authentic Affiliate URL generated from your Shopee Affiliate Dashboard."
      );
    }

    let campaignId: string | null = null;
    if (input.campaignCode) {
      const campaign = await prisma.affiliateCampaign.findUnique({
        where: { code: input.campaignCode },
      });
      campaignId = campaign?.id ?? null;
    }

    if (input.productId) {
      await prisma.affiliateLink.updateMany({
        where: { productId: input.productId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    const saved = await prisma.affiliateLink.create({
      data: {
        productId: input.productId ?? null,
        campaignId,
        originUrl: originCheck.normalizedUrl,
        affiliateUrl,
        shortUrl,
        subIds: subIdCheck.sanitized,
        status: isVerified ? AffiliateLinkStatus.ACTIVE : AffiliateLinkStatus.PENDING_VERIFICATION,
        source,
        isPrimary: true,
        isVerified,
        verifiedAt: isVerified ? new Date() : null,
        lastCheckedAt: new Date(),
      },
    });

    const qrCodeDataUrl = await QRCode.toDataURL(saved.affiliateUrl, {
      width: 240,
      margin: 1,
    });

    return {
      link: saved,
      parsedOrigin: originCheck,
      qrCodeDataUrl,
    };
  }
}
