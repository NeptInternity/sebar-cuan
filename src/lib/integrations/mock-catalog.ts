import type { ProductOffer } from "./shopee";

// Deterministic sample catalog for INTEGRATIONS_MODE=mock. It mirrors the shape
// of productOfferV2 results so the whole flow can be tested without Shopee.
const BASE: [string, number, number, number, number, string, string][] = [
  // name, price, rating, sold, commission %, category, shop
  [
    "Rice cooker mini 0,8 L anti lengket",
    189000,
    4.9,
    3200,
    10,
    "Dapur",
    "RumahNyaman Official",
  ],
  [
    "Tumbler stainless 900 ml tahan panas 12 jam",
    59900,
    4.8,
    12000,
    8,
    "Dapur",
    "Botolku Store",
  ],
  [
    "Rak sepatu lipat 5 susun tanpa baut",
    74500,
    4.7,
    5100,
    12,
    "Rumah tangga",
    "Rapi Rumah",
  ],
  [
    "Lampu tidur sensor gerak isi ulang USB",
    42000,
    4.8,
    8400,
    9,
    "Elektronik",
    "TerangTerus",
  ],
  [
    "Set pisau dapur 6 pcs dengan stand",
    98000,
    4.9,
    2700,
    11,
    "Dapur",
    "RumahNyaman Official",
  ],
  [
    "Blender portabel USB 380 ml",
    129000,
    4.6,
    6000,
    7,
    "Elektronik",
    "GadgetDapur",
  ],
  [
    "Kotak makan 3 sekat microwave safe",
    35500,
    4.8,
    15000,
    6,
    "Dapur",
    "Botolku Store",
  ],
  [
    "Organizer kulkas transparan isi 4",
    49900,
    4.7,
    4400,
    13,
    "Rumah tangga",
    "Rapi Rumah",
  ],
  [
    "Talenan kayu jati anti jamur 35 cm",
    67000,
    4.8,
    3900,
    10,
    "Dapur",
    "Kayu Asri",
  ],
  [
    "Spatula silikon set 5 tahan panas",
    39900,
    4.7,
    9800,
    9,
    "Dapur",
    "GadgetDapur",
  ],
  [
    "Gantungan baju lipat hemat tempat isi 10",
    29900,
    4.6,
    21000,
    8,
    "Rumah tangga",
    "Rapi Rumah",
  ],
  [
    "Vacuum cleaner genggam tanpa kabel",
    249000,
    4.5,
    1900,
    6,
    "Elektronik",
    "BersihPro",
  ],
  [
    "Diffuser aromaterapi 300 ml LED",
    85000,
    4.7,
    5300,
    11,
    "Rumah tangga",
    "Wangi Rumah",
  ],
  [
    "Timbangan dapur digital 5 kg",
    45000,
    4.8,
    11000,
    9,
    "Dapur",
    "GadgetDapur",
  ],
  [
    "Serum wajah niacinamide 20 ml",
    59000,
    4.8,
    30000,
    14,
    "Kecantikan",
    "GlowLokal",
  ],
  [
    "Sunscreen gel SPF 50 PA++++ 50 ml",
    72000,
    4.9,
    26000,
    12,
    "Kecantikan",
    "GlowLokal",
  ],
  [
    "Sisir catok pelurus rambut keramik",
    99000,
    4.6,
    7200,
    10,
    "Kecantikan",
    "CantikHemat",
  ],
  [
    "Botol minum olahraga 1 L penanda waktu",
    39000,
    4.7,
    18000,
    9,
    "Olahraga",
    "AktifTerus",
  ],
  [
    "Matras yoga 6 mm anti slip",
    119000,
    4.8,
    4100,
    10,
    "Olahraga",
    "AktifTerus",
  ],
  [
    "Resistance band set 5 level",
    55000,
    4.7,
    8800,
    12,
    "Olahraga",
    "AktifTerus",
  ],
  [
    "Tas selempang kanvas anti air",
    89000,
    4.7,
    6400,
    11,
    "Fashion",
    "Ransel Kita",
  ],
  [
    "Kaos kaki katun isi 6 pasang",
    45000,
    4.8,
    25000,
    8,
    "Fashion",
    "Ransel Kita",
  ],
  [
    "Powerbank 10000 mAh fast charging",
    159000,
    4.7,
    9100,
    5,
    "Elektronik",
    "TerangTerus",
  ],
  [
    "Lampu LED strip RGB 5 m remote",
    69000,
    4.5,
    7700,
    10,
    "Elektronik",
    "TerangTerus",
  ],
];

function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function mockCatalog(): ProductOffer[] {
  return BASE.map(
    ([name, price, rating, sold, commission, category, shop], index) => {
      const externalId = String(22000000000 + (hash(name) % 900000000));
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      return {
        externalId,
        name,
        price,
        rating,
        salesCount: sold,
        commissionRate: commission,
        category,
        shopName: shop,
        imageUrls: [1, 2, 3, 4, 5, 6].map(
          (n) => `/mock-images/${index + 1}-${n}.svg`,
        ),
        productUrl: `https://shopee.co.id/${slug}-i.${100000 + index}.${externalId}`,
        offerUrl: null,
      };
    },
  );
}

export function mockShortLink(url: string, subIds: string[]) {
  const code = (
    hash(`${url}|${subIds.join("|")}`) + hash(subIds.join(","))
  ).toString(36);
  return `https://s.shopee.co.id/${code.slice(0, 10)}`;
}

export function stableNumber(text: string, modulo: number) {
  return hash(text) % modulo;
}
