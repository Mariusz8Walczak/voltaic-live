/**
 * Domain types shared by every storefront template and every platform client.
 * Platform-neutral: clients map WooCommerce / Medusa / Shopify / Shopware payloads into these.
 */

/** Amount in minor units (grosze, cents) to avoid floating point drift. */
export interface Money {
  amount: number;
  currency: string;
}

export interface Image {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  image?: Image;
  parentId?: string;
  productCount: number;
}

export interface OptionValue {
  value: string;
  label: string;
  /** CSS color for color swatches. */
  swatch?: string;
}

export interface ProductOption {
  code: string;
  label: string;
  display: "swatch" | "button" | "select";
  values: OptionValue[];
}

export interface Variant {
  id: string;
  sku: string;
  options: Record<string, string>;
  price: Money;
  compareAtPrice?: Money;
  /** Lowest price in the last 30 days before the current promotion (Omnibus directive). */
  lowestPrice30d?: Money;
  inStock: boolean;
  leadTimeDays?: number;
  /** Returnable container deposit added on top of the price (PL deposit system). */
  deposit?: Money;
  /** Price per unit of measure, required in PL/EU when sold by weight/volume (e.g. 1 kg). */
  unitPrice?: UnitPrice;
}

export interface UnitPrice {
  price: Money;
  unit: string;
}

/** Non-variant filterable attribute (brand, material, collection...). */
export interface ProductAttribute {
  code: string;
  label: string;
  value: string;
  valueLabel: string;
}

/** Mandatory food information (EU 1169/2011) - shown before purchase (C16). */
export interface FoodInfo {
  ingredients: string;
  /** Allergens to emphasise in the ingredient list. */
  allergens: string[];
  nutritionBasis: "100 g" | "100 ml";
  nutrition: { label: string; value: string }[];
  netQuantity: string;
  storage: string;
  producer: string;
}

export type ProductBadge = "new" | "sale" | "bestseller" | "made-to-order" | "seasonal" | "chilled";

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  categoryIds: string[];
  images: Image[];
  options: ProductOption[];
  variants: Variant[];
  badges: ProductBadge[];
  specs: ProductSpec[];
  rating?: { average: number; count: number };
  relatedIds: string[];
  foodInfo?: FoodInfo;
  attributes?: ProductAttribute[];
}

/** Lightweight shape for listings and carousels. */
export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  images: Image[];
  price: Money;
  compareAtPrice?: Money;
  lowestPrice30d?: Money;
  badges: ProductBadge[];
  swatches: OptionValue[];
  rating?: { average: number; count: number };
  inStock: boolean;
  /** Set when the product has exactly one variant, so listings can offer quick add. */
  quickAddVariantId?: string;
  unitPrice?: UnitPrice;
  /** Short line under the name on cards, e.g. brand or weight. */
  subtitle?: string;
}

export type SortKey = "featured" | "price-asc" | "price-desc" | "newest" | "name";

export interface ProductQuery {
  category?: string;
  search?: string;
  /** facet code -> selected values */
  filters?: Record<string, string[]>;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
}

export interface ProductPage {
  items: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export interface FacetValue {
  value: string;
  label: string;
  count: number;
  swatch?: string;
}

export interface Facet {
  code: string;
  label: string;
  type: "list" | "swatch" | "price-range";
  values: FacetValue[];
}

export interface CartLine {
  id: string;
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  image?: Image;
  optionsLabel: string;
  quantity: number;
  unitPrice: Money;
  total: Money;
}

export interface Cart {
  id: string;
  lines: CartLine[];
  itemCount: number;
  subtotal: Money;
  discount: Money;
  shipping?: Money;
  /** Sum of returnable container deposits (shown separately, not discounted). */
  deposits?: Money;
  total: Money;
  couponCodes: string[];
  /** Threshold for free shipping, if the shop has one. */
  freeShippingThreshold?: Money;
  /**
   * Platform checkout page for this cart - set only by clients with `capabilities.checkout === "hosted"`
   * (e.g. Shopify `cart.checkoutUrl`). Templates link straight to it; headless clients leave it unset.
   */
  checkoutUrl?: string;
}

export interface ShippingMethod {
  id: string;
  label: string;
  price: Money;
  /** e.g. InPost locker picker needed. */
  requiresPickupPoint: boolean;
  etaDays?: [number, number];
}

/** A parcel locker / pickup point the customer picks in checkout (e.g. InPost Paczkomat). */
export interface PickupPoint {
  /** Carrier's point code, e.g. "KRA010" - what the order stores. */
  id: string;
  /** Display name, e.g. "Paczkomat KRA010". */
  name: string;
  street: string;
  postcode: string;
  city: string;
  /** Where exactly, e.g. "przy sklepie Biedronka". */
  description?: string;
  open247: boolean;
}

export interface PickupPointQuery {
  /** Shipping method the point is for (provider is derived from it). */
  methodId: string;
  /** Free text: city, postcode, street or point code. */
  text: string;
}

export interface PaymentMethod {
  id: string;
  label: string;
  kind: "redirect" | "offline" | "on-delivery";
}

export type CheckoutStart =
  | { kind: "redirect"; url: string }
  | { kind: "next-step"; step: "payment" | "confirmation"; orderId: string };

export interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface OrderSummary {
  id: string;
  number: string;
  placedAt: string;
  status: string;
  total: Money;
}

export interface ContentPage {
  slug: string;
  title: string;
  body: string;
}

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  image?: Image;
  publishedAt: string;
}
