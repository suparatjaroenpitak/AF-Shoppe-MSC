import { ShopeeApiClient } from "./api-client";
import {
  shopeeOfferV2ResponseSchema,
  shopOfferV2ResponseSchema,
  type ShopeeOfferNode,
  type ShopeeShopOfferNode,
} from "./schemas";

const SHOPEE_OFFER_V2_QUERY = `
  query ShopeeOfferV2($keyword: String, $sortType: Int, $page: Int, $limit: Int) {
    shopeeOfferV2(keyword: $keyword, sortType: $sortType, page: $page, limit: $limit) {
      nodes {
        commissionRate
        imageUrl
        offerLink
        originalLink
        offerName
        offerType
        categoryId
        collectionId
        periodStartTime
        periodEndTime
      }
      pageInfo {
        page
        limit
        hasNextPage
      }
    }
  }
`;

const SHOP_OFFER_V2_QUERY = `
  query ShopOfferV2($keyword: String, $shopId: Int64, $sortType: Int, $page: Int, $limit: Int) {
    shopOfferV2(keyword: $keyword, shopId: $shopId, sortType: $sortType, page: $page, limit: $limit) {
      nodes {
        commissionRate
        imageUrl
        offerLink
        originalLink
        shopId
        shopName
        ratingStar
        shopType
        remainingBudget
        periodStartTime
        periodEndTime
      }
      pageInfo {
        page
        limit
        hasNextPage
      }
    }
  }
`;

export class ShopeeCampaignService {
  constructor(private readonly client: ShopeeApiClient = new ShopeeApiClient()) {}

  async fetchShopeeOffers(params: {
    keyword?: string;
    sortType?: number;
    page?: number;
    limit?: number;
  } = {}): Promise<{ nodes: ShopeeOfferNode[]; hasNextPage: boolean }> {
    const data = await this.client.execute({
      operationName: "shopeeOfferV2",
      query: SHOPEE_OFFER_V2_QUERY,
      variables: {
        keyword: params.keyword,
        sortType: params.sortType ?? 1,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
      schema: shopeeOfferV2ResponseSchema,
    });

    return {
      nodes: data.shopeeOfferV2.nodes,
      hasNextPage: data.shopeeOfferV2.pageInfo?.hasNextPage ?? false,
    };
  }

  async fetchShopOffers(params: {
    keyword?: string;
    shopId?: number;
    sortType?: number;
    page?: number;
    limit?: number;
  } = {}): Promise<{ nodes: ShopeeShopOfferNode[]; hasNextPage: boolean }> {
    const data = await this.client.execute({
      operationName: "shopOfferV2",
      query: SHOP_OFFER_V2_QUERY,
      variables: {
        keyword: params.keyword,
        shopId: params.shopId,
        sortType: params.sortType ?? 1,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
      schema: shopOfferV2ResponseSchema,
    });

    return {
      nodes: data.shopOfferV2.nodes,
      hasNextPage: data.shopOfferV2.pageInfo?.hasNextPage ?? false,
    };
  }
}
