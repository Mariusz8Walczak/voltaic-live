import type { MockCatalogId } from "@ecomm/storefront-kit/mock";

/** Shop configuration (copied from the factory-generated shop; origin comes from VITE_SHOP_ORIGIN at build time). */
interface ShopConfig {
  name: string;
  tagline: string;
  announcement: string;
  contactEmail: string;
  contactPhone: string;
  locale: string;
  currency: string;
  preset: string;
  /** Mock catalogue of the preset family, used when SALEOR_API_URL is not set. */
  mockCatalog: MockCatalogId;
  /** Canonical origin for JSON-LD and canonical URLs (manifest infra.domain). */
  origin: string;
}

export const shopConfig: ShopConfig = {
  name: "Voltaic Supply",
  tagline: "Specs first. Gear that earns its place on your desk.",
  announcement: "Demo store — Stripe test mode, no real charges",
  contactEmail: "",
  contactPhone: "",
  locale: "en-US",
  currency: "USD",
  preset: "circuit-spec",
  mockCatalog: "electronics",
  origin: (import.meta.env.VITE_SHOP_ORIGIN as string | undefined) ?? "http://127.0.0.1:5190",
};
