import "server-only";
import { createHash } from "node:crypto";
import { integrationsMode } from "@/lib/config";
import { IntegrationError, requestJson } from "./http";
import { mockCatalog, mockShortLink } from "./mock-catalog";

export type ProductOffer = {
  externalId: string;
  name: string;
  price: number;
  rating: number;
  salesCount: number;
  commissionRate: number; // percent, e.g. 10 for 10%
  category: string;
  shopName: string;
  imageUrls: string[];
  productUrl: string;
  offerUrl: string | null;
};

export type CatalogSort = "commission" | "sales" | "price_asc" | "price_desc";
export type CatalogQuery = {
  keyword?: string;
  category?: string;
  maxPrice?: number;
  minRating?: number;
  minCommission?: number;
  sort: CatalogSort;
  page: number;
  limit: number;
};

export type Conversion = {
  orderId: string;
  itemId: string;
  itemName: string;
  status: string;
  commission: number;
  orderAmount: number | null;
  purchaseTime: Date;
  // Shopee joins subIds with "-"; attribution compares the whole string.
  utmContent: string;
};

export type ShopeeCredentials = { appId: string; secret: string };

const ENDPOINT =
  process.env.SHOPEE_AFFILIATE_ENDPOINT ||
  "https://open-api.affiliate.shopee.co.id/graphql";

const SORT_TYPE: Record<CatalogSort, number> = {
  sales: 2,
  price_desc: 3,
  price_asc: 4,
  commission: 5,
};

function applyFilters(items: ProductOffer[], query: CatalogQuery) {
  const keyword = query.keyword?.trim().toLowerCase();
  const sorters: Record<
    CatalogSort,
    (a: ProductOffer, b: ProductOffer) => number
  > = {
    commission: (a, b) => b.commissionRate - a.commissionRate,
    sales: (a, b) => b.salesCount - a.salesCount,
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
  };
  return items
    .filter(
      (item) =>
        (!keyword ||
          `${item.name} ${item.category} ${item.shopName}`
            .toLowerCase()
            .includes(keyword)) &&
        (!query.category || item.category === query.category) &&
        (query.maxPrice === undefined || item.price < query.maxPrice) &&
        (query.minRating === undefined || item.rating >= query.minRating) &&
        (query.minCommission === undefined ||
          item.commissionRate >= query.minCommission),
    )
    .sort(sorters[query.sort]);
}

// Shopee Affiliate Open API signing: SHA256(AppId + Timestamp + Payload + Secret).
async function graphql<T>(
  credentials: ShopeeCredentials,
  query: string,
): Promise<T> {
  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha256")
    .update(`${credentials.appId}${timestamp}${payload}${credentials.secret}`)
    .digest("hex");
  const body = await requestJson<{
    data?: T;
    errors?: { message: string; extensions?: { code?: number } }[];
  }>(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `SHA256 Credential=${credentials.appId}, Timestamp=${timestamp}, Signature=${signature}`,
    },
    body: payload,
  });
  if (body.errors?.length || !body.data)
    throw new IntegrationError(
      body.errors?.[0]?.message || "Shopee API menolak permintaan.",
      {
        code: body.errors?.[0]?.extensions?.code,
        retryable: false,
      },
    );
  return body.data;
}

const str = (value: string) => JSON.stringify(value);
const percent = (value: unknown) => {
  const rate = Number(value) || 0;
  return rate <= 1 ? Math.round(rate * 1000) / 10 : rate;
};

export function shopeeClient(credentials: ShopeeCredentials | null) {
  const mock = integrationsMode() === "mock";
  const live = () => {
    if (!credentials)
      throw new IntegrationError(
        "Simpan AppID dan Secret Shopee Affiliate dulu di halaman Akun.",
        {
          code: "SHOPEE_NOT_CONNECTED",
        },
      );
    return credentials;
  };

  return {
    mode: mock ? ("mock" as const) : ("live" as const),

    async verify() {
      if (mock) return;
      await graphql(
        live(),
        "{ productOfferV2(page: 1, limit: 1) { nodes { itemId } } }",
      );
    },

    async searchProducts(
      query: CatalogQuery,
    ): Promise<{ items: ProductOffer[]; hasMore: boolean }> {
      if (mock) {
        const all = applyFilters(mockCatalog(), query);
        const start = (query.page - 1) * query.limit;
        return {
          items: all.slice(start, start + query.limit),
          hasMore: all.length > start + query.limit,
        };
      }
      const args = [
        query.keyword ? `keyword: ${str(query.keyword)}` : null,
        `sortType: ${SORT_TYPE[query.sort]}`,
        `page: ${query.page}`,
        `limit: ${Math.min(query.limit, 50)}`,
      ].filter(Boolean);
      type Node = {
        itemId: number | string;
        productName: string;
        price?: string;
        priceMin?: string;
        commissionRate?: string;
        ratingStar?: string;
        sales?: number;
        imageUrl?: string;
        shopName?: string;
        productLink: string;
        offerLink?: string;
      };
      const data = await graphql<{
        productOfferV2: { nodes: Node[]; pageInfo?: { hasNextPage?: boolean } };
      }>(
        live(),
        `{ productOfferV2(${args.join(", ")}) { nodes { itemId productName price priceMin commissionRate ratingStar sales imageUrl shopName productLink offerLink } pageInfo { hasNextPage } } }`,
      );
      const items = data.productOfferV2.nodes.map((node) => ({
        externalId: String(node.itemId),
        name: node.productName,
        price: Number(node.priceMin ?? node.price) || 0,
        rating: Number(node.ratingStar) || 0,
        salesCount: Number(node.sales) || 0,
        commissionRate: percent(node.commissionRate),
        category: query.category ?? "",
        shopName: node.shopName ?? "",
        imageUrls: node.imageUrl ? [node.imageUrl] : [],
        productUrl: node.productLink,
        offerUrl: node.offerLink ?? null,
      }));
      return {
        items: applyFilters(items, { ...query, category: undefined }),
        hasMore: Boolean(data.productOfferV2.pageInfo?.hasNextPage),
      };
    },

    async generateShortLink(originUrl: string, subIds: string[]) {
      if (mock) return mockShortLink(originUrl, subIds);
      const data = await graphql<{ generateShortLink: { shortLink: string } }>(
        live(),
        `mutation { generateShortLink(input: { originUrl: ${str(originUrl)}, subIds: ${JSON.stringify(subIds)} }) { shortLink } }`,
      );
      return data.generateShortLink.shortLink;
    },

    // Live only. Mock orders are produced from recorded clicks by the
    // analytics service so they line up with real /go traffic.
    async conversionReport(from: Date, to: Date): Promise<Conversion[]> {
      if (mock) return [];
      const conversions: Conversion[] = [];
      let scrollId: string | null = null;
      for (let page = 0; page < 20; page++) {
        type Report = {
          conversionReport: {
            nodes: {
              purchaseTime: number;
              utmContent?: string;
              orders: {
                orderId: string;
                orderStatus: string;
                items: {
                  itemId: string | number;
                  itemName: string;
                  itemTotalCommission?: string;
                  actualAmount?: string;
                }[];
              }[];
            }[];
            pageInfo: { hasNextPage: boolean; scrollId?: string };
          };
        };
        const data: Report = await graphql<Report>(
          live(),
          `{ conversionReport(purchaseTimeStart: ${Math.floor(from.getTime() / 1000)}, purchaseTimeEnd: ${Math.floor(to.getTime() / 1000)}, limit: 500${scrollId ? `, scrollId: ${str(scrollId)}` : ""}) { nodes { purchaseTime utmContent orders { orderId orderStatus items { itemId itemName itemTotalCommission actualAmount } } } pageInfo { hasNextPage scrollId } } }`,
        );
        for (const node of data.conversionReport.nodes)
          for (const order of node.orders)
            for (const item of order.items)
              conversions.push({
                orderId: order.orderId,
                itemId: String(item.itemId),
                itemName: item.itemName,
                status: order.orderStatus.toLowerCase(),
                commission: Number(item.itemTotalCommission) || 0,
                orderAmount: item.actualAmount
                  ? Number(item.actualAmount)
                  : null,
                purchaseTime: new Date(node.purchaseTime * 1000),
                utmContent: node.utmContent ?? "",
              });
        if (!data.conversionReport.pageInfo.hasNextPage) break;
        scrollId = data.conversionReport.pageInfo.scrollId ?? null;
        if (!scrollId) break;
      }
      return conversions;
    },
  };
}
