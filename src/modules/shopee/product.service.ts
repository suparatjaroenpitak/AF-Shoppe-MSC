import { ShopeeApiClient } from "./api-client";
import {
  productOfferV2ResponseSchema,
  type ShopeeProductOfferNode,
} from "./schemas";

export interface ProductOfferQueryParams {
  keyword?: string;
  shopId?: number;
  itemId?: number;
  listType?: number;
  sortType?: number;
  page?: number;
  limit?: number;
}

const PRODUCT_OFFER_V2_QUERY = `
  query ProductOfferV2(
    $keyword: String
    $shopId: Int64
    $itemId: Int64
    $listType: Int
    $sortType: Int
    $page: Int
    $limit: Int
  ) {
    productOfferV2(
      keyword: $keyword
      shopId: $shopId
      itemId: $itemId
      listType: $listType
      sortType: $sortType
      page: $page
      limit: $limit
    ) {
      nodes {
        itemId
        shopId
        productName
        commissionRate
        sellerCommissionRate
        shopeeCommissionRate
        commission
        price
        priceMin
        priceMax
        sales
        ratingStar
        imageUrl
        shopName
        productLink
        offerLink
        periodStartTime
        periodEndTime
        productCatIds
      }
      pageInfo {
        page
        limit
        hasNextPage
      }
    }
  }
`;

export class ShopeeProductService {
  constructor(private readonly client: ShopeeApiClient = new ShopeeApiClient()) {}

  async fetchProductOffers(params: ProductOfferQueryParams = {}): Promise<{
    nodes: ShopeeProductOfferNode[];
    hasNextPage: boolean;
    page: number;
  }> {
    const page = params.page ?? 1;
    const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);

    const data = await this.client.execute({
      operationName: "productOfferV2",
      query: PRODUCT_OFFER_V2_QUERY,
      variables: {
        keyword: params.keyword,
        shopId: params.shopId,
        itemId: params.itemId,
        listType: params.listType ?? 0,
        sortType: params.sortType ?? 2,
        page,
        limit,
      },
      schema: productOfferV2ResponseSchema,
    });

    return {
      nodes: data.productOfferV2.nodes,
      hasNextPage: data.productOfferV2.pageInfo?.hasNextPage ?? false,
      page,
    };
  }
}
