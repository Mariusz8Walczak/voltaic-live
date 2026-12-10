import { MockCommerceClient, type MockCatalog } from "./mock-client.js";
import * as furniture from "./fixtures-furniture.js";
import * as juice from "./fixtures-juice.js";
import * as fashion from "./fixtures-fashion.js";
import * as jewellery from "./fixtures-jewellery.js";
import * as electronics from "./fixtures-electronics.js";
import * as grocery from "./fixtures-grocery.js";
import * as soda from "./fixtures-soda.js";
import * as herbal from "./fixtures-herbal.js";
import * as electronicsEn from "./fixtures-electronics-en.js";
import * as jewelleryEn from "./fixtures-jewellery-en.js";
import * as groceryEn from "./fixtures-grocery-en.js";
import type { PaymentMethod } from "../types.js";

export { MockCommerceClient, toSummary, type MockCatalog } from "./mock-client.js";
export { placeholderImage, type PlaceholderShape } from "./placeholder.js";
export { EN_VIEW_LABEL, buildFixtureProduct, slugify, type FixtureSpec, type ViewLabel } from "./fixture-builder.js";

const PLN = "PLN";

export const furnitureCatalog: MockCatalog = {
  currency: PLN,
  categories: furniture.categories,
  products: furniture.products,
  pages: furniture.pages,
  posts: furniture.posts,
  freeShippingFrom: 50000,
  shippingMethods: [
    { id: "inpost-locker", label: "Paczkomat InPost", price: { amount: 1499, currency: PLN }, requiresPickupPoint: true, etaDays: [1, 2] },
    { id: "courier", label: "Kurier", price: { amount: 1999, currency: PLN }, requiresPickupPoint: false, etaDays: [1, 3] },
    { id: "own-transport", label: "Transport własny z wniesieniem", price: { amount: 14900, currency: PLN }, requiresPickupPoint: false, etaDays: [5, 10] },
    { id: "pickup", label: "Odbiór osobisty w pracowni", price: { amount: 0, currency: PLN }, requiresPickupPoint: false },
  ],
  alwaysPaidShipping: ["own-transport"],
};

/** Cold-pressed juices: chilled goods - no parcel lockers, chilled courier or pickup only. */
export const juiceCatalog: MockCatalog = {
  currency: PLN,
  categories: juice.categories,
  products: juice.products,
  pages: juice.pages,
  posts: juice.posts,
  freeShippingFrom: 15000,
  shippingMethods: [
    { id: "chilled-courier", label: "Kurier chłodniczy (wt., czw.)", price: { amount: 2490, currency: PLN }, requiresPickupPoint: false, etaDays: [1, 2] },
    { id: "pickup", label: "Odbiór w tłoczni", price: { amount: 0, currency: PLN }, requiresPickupPoint: false },
  ],
};

const parcel = (lockerPrice: number, courierPrice: number) => [
  { id: "inpost-locker", label: "Paczkomat InPost", price: { amount: lockerPrice, currency: PLN }, requiresPickupPoint: true, etaDays: [1, 2] as [number, number] },
  { id: "courier", label: "Kurier", price: { amount: courierPrice, currency: PLN }, requiresPickupPoint: false, etaDays: [1, 2] as [number, number] },
];

export const fashionCatalog: MockCatalog = {
  currency: PLN,
  categories: fashion.categories,
  products: fashion.products,
  pages: fashion.pages,
  posts: fashion.posts,
  freeShippingFrom: 30000,
  shippingMethods: parcel(1299, 1699),
};

export const jewelleryCatalog: MockCatalog = {
  currency: PLN,
  categories: jewellery.categories,
  products: jewellery.products,
  pages: jewellery.pages,
  posts: jewellery.posts,
  freeShippingFrom: 20000,
  shippingMethods: [
    { id: "insured-courier", label: "Kurier ubezpieczony", price: { amount: 1999, currency: PLN }, requiresPickupPoint: false, etaDays: [1, 2] },
    { id: "pickup", label: "Odbiór w pracowni", price: { amount: 0, currency: PLN }, requiresPickupPoint: false },
  ],
};

export const electronicsCatalog: MockCatalog = {
  currency: PLN,
  categories: electronics.categories,
  products: electronics.products,
  pages: electronics.pages,
  posts: electronics.posts,
  freeShippingFrom: 9900,
  shippingMethods: parcel(999, 1499),
};

/** Fresh food: own delivery in time windows + pickup, no parcel lockers. */
export const groceryCatalog: MockCatalog = {
  currency: PLN,
  categories: grocery.categories,
  products: grocery.products,
  pages: grocery.pages,
  posts: grocery.posts,
  freeShippingFrom: 20000,
  shippingMethods: [
    { id: "own-delivery", label: "Dowóz w oknie 2-godzinnym", price: { amount: 1490, currency: PLN }, requiresPickupPoint: false, etaDays: [1, 1] },
    { id: "pickup", label: "Odbiór w sklepie przy gospodarstwie", price: { amount: 0, currency: PLN }, requiresPickupPoint: false },
  ],
};

/** Lemonades in glass: lockers allowed (shelf-stable), deposit 0.50 PLN per bottle. */
export const sodaCatalog: MockCatalog = {
  currency: PLN,
  categories: soda.categories,
  products: soda.products,
  pages: soda.pages,
  posts: soda.posts,
  freeShippingFrom: 15000,
  shippingMethods: parcel(1499, 1999),
};

export const herbalCatalog: MockCatalog = {
  currency: PLN,
  categories: herbal.categories,
  products: herbal.products,
  pages: herbal.pages,
  posts: herbal.posts,
  freeShippingFrom: 12000,
  shippingMethods: parcel(1099, 1499),
};

export const mockCatalogs = {
  furniture: furnitureCatalog,
  juice: juiceCatalog,
  fashion: fashionCatalog,
  jewellery: jewelleryCatalog,
  electronics: electronicsCatalog,
  grocery: groceryCatalog,
  soda: sodaCatalog,
  herbal: herbalCatalog,
} as const;
export type MockCatalogId = keyof typeof mockCatalogs;

// ---- English (US) catalogues: the showcase shops (PRD-012, en-US, USD) ----

const USD = "USD";
const EN_CATALOG = {
  language: "en",
  availabilityFacet: { code: "availability", label: "Availability", value: "in-stock", valueLabel: "In stock" },
  paymentMethods: [
    { id: "card", label: "Credit or debit card", kind: "redirect" },
    { id: "paypal", label: "PayPal", kind: "redirect" },
  ] satisfies PaymentMethod[],
} as const;

export const electronicsCatalogEn: MockCatalog = {
  ...EN_CATALOG,
  currency: USD,
  categories: electronicsEn.categories,
  products: electronicsEn.products,
  pages: electronicsEn.pages,
  posts: electronicsEn.posts,
  freeShippingFrom: 5000,
  shippingMethods: [
    { id: "ground", label: "Standard (UPS Ground)", price: { amount: 699, currency: USD }, requiresPickupPoint: false, etaDays: [3, 5] },
    { id: "express", label: "Express (2-day)", price: { amount: 1999, currency: USD }, requiresPickupPoint: false, etaDays: [2, 2] },
  ],
  alwaysPaidShipping: ["express"],
};

export const jewelleryCatalogEn: MockCatalog = {
  ...EN_CATALOG,
  currency: USD,
  categories: jewelleryEn.categories,
  products: jewelleryEn.products,
  pages: jewelleryEn.pages,
  posts: jewelleryEn.posts,
  shippingMethods: [
    { id: "insured", label: "Insured shipping, signature required", price: { amount: 0, currency: USD }, requiresPickupPoint: false, etaDays: [2, 4] },
    { id: "overnight", label: "Insured overnight", price: { amount: 3500, currency: USD }, requiresPickupPoint: false, etaDays: [1, 1] },
  ],
  alwaysPaidShipping: ["overnight"],
};

/** Local delivery in 2-hour windows + pickup at the market, no carriers. */
export const groceryCatalogEn: MockCatalog = {
  ...EN_CATALOG,
  currency: USD,
  categories: groceryEn.categories,
  products: groceryEn.products,
  pages: groceryEn.pages,
  posts: groceryEn.posts,
  freeShippingFrom: 7500,
  shippingMethods: [
    { id: "local-delivery", label: "Local delivery, 2-hour window", price: { amount: 599, currency: USD }, requiresPickupPoint: false, etaDays: [1, 1] },
    { id: "pickup", label: "Pickup at the market", price: { amount: 0, currency: USD }, requiresPickupPoint: false },
  ],
};

/**
 * Catalogues in other languages, by catalogue id and language subtag. A shop whose locale has an entry here gets it
 * from createMockClient(id, locale); every other locale gets the Polish catalogue (mockCatalogs).
 */
export const localizedMockCatalogs: Partial<Record<MockCatalogId, Partial<Record<string, MockCatalog>>>> = {
  electronics: { en: electronicsCatalogEn },
  grocery: { en: groceryCatalogEn },
  jewellery: { en: jewelleryCatalogEn },
};

/** The catalogue for a shop: its locale's language version when one exists ("en-US" -> en), else the Polish one. */
export function mockCatalogFor(id: MockCatalogId, locale?: string): MockCatalog {
  const lang = locale === undefined ? "pl" : (locale.split("-")[0] ?? "").toLowerCase();
  return localizedMockCatalogs[id]?.[lang] ?? mockCatalogs[id];
}

export function createMockClient(id: MockCatalogId, locale?: string): MockCommerceClient {
  return new MockCommerceClient(mockCatalogFor(id, locale));
}

export function createFurnitureMockClient(): MockCommerceClient {
  return createMockClient("furniture");
}
