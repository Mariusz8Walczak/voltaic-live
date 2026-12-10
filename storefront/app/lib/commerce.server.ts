import type { CommerceClient } from "@ecomm/storefront-kit";
import { createMockClient } from "@ecomm/storefront-kit/mock";
import { SaleorCommerceClient, type FacetDef } from "@voltaic/commerce-client-saleor";
import { createCookie } from "react-router";
import { shopConfig } from "./shop.config";

/**
 * Saleor GraphQL (SALEOR_API_URL, server-side URL, e.g. http://api:8000/graphql/ in Docker). Without it the shop runs
 * on the mock catalogue so a fresh clone builds and renders before Saleor is up.
 */
export const facets: FacetDef[] = [
  { code: "brand", kind: "choice" },
  { code: "anc", kind: "boolean", label: "Noise cancelling", yes: "Active (ANC)", no: "None" },
  {
    code: "battery-life-h",
    kind: "numeric",
    label: "Battery life",
    buckets: [
      { value: "up-to-10h", label: "Up to 10 h", max: 10 },
      { value: "11-20h", label: "11–20 h", min: 10.01, max: 20 },
      { value: "21-35h", label: "21–35 h", min: 20.01, max: 35 },
      { value: "over-35h", label: "Over 35 h", min: 35.01 },
    ],
  },
  {
    code: "charger-power-w",
    kind: "numeric",
    label: "Charging power",
    buckets: [
      { value: "up-to-30w", label: "Up to 30 W", max: 30 },
      { value: "31-65w", label: "31–65 W", min: 30.01, max: 65 },
      { value: "66-100w", label: "66–100 W", min: 65.01, max: 100 },
      { value: "over-100w", label: "Over 100 W", min: 100.01 },
    ],
  },
  { code: "usb-pd", kind: "boolean", label: "USB Power Delivery" },
  { code: "connectors", kind: "choice" },
  { code: "color", kind: "choice" },
  { code: "availability", kind: "availability" },
];

function createSaleor(): SaleorCommerceClient | null {
  const apiUrl = process.env.SALEOR_API_URL;
  if (!apiUrl) return null;
  return new SaleorCommerceClient({
    apiUrl,
    channel: process.env.SALEOR_CHANNEL ?? "default-channel",
    currency: shopConfig.currency,
    facets,
    // Production: storefront -> http://api:8000 on the private network while Saleor's PUBLIC_URL is https.
    headers: process.env.SALEOR_FORWARDED_PROTO ? { "x-forwarded-proto": process.env.SALEOR_FORWARDED_PROTO } : {},
  });
}

const g = globalThis as unknown as { __saleor?: SaleorCommerceClient | null; __commerce?: CommerceClient };
/** Saleor-specific checkout API (null when running on the mock catalogue). */
export const saleor: SaleorCommerceClient | null = g.__saleor === undefined ? (g.__saleor = createSaleor()) : g.__saleor;
export const commerce: CommerceClient = (g.__commerce ??= saleor ?? createMockClient(shopConfig.mockCatalog, shopConfig.locale));

const secure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
export const cartCookie = createCookie("cart", { path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 60 * 60 * 24 * 30 });

export async function getCartId(request: Request): Promise<string | undefined> {
  const v = (await cartCookie.parse(request.headers.get("Cookie"))) as unknown;
  return typeof v === "string" && v.length > 0 ? v : undefined;
}
