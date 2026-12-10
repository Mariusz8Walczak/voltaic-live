/**
 * Pure Saleor -> storefront-kit mapping. No I/O: unit-tested in test/mapping.test.ts.
 * Amounts: Saleor returns decimals as JSON floats in the major unit; we convert to integer minor units once, here.
 */
import type {
  Cart,
  CartLine,
  Category,
  Facet,
  Image,
  Money,
  Product,
  ProductAttribute,
  ProductBadge,
  ProductOption,
  ProductSpec,
  ProductSummary,
  ShippingMethod,
  Variant,
} from "@ecomm/storefront-kit";

// ---------------------------------------------------------------- raw shapes (subset of the Saleor schema we query)

export interface RawMoney {
  amount: number;
  currency: string;
}
export interface RawTaxed {
  gross: RawMoney;
}
export interface RawAssignedAttribute {
  attribute: { slug: string; name: string; inputType: string };
  choice?: { name: string | null; slug: string | null } | null;
  choices?: { name: string | null; slug: string | null }[] | null;
  swatch?: { name: string | null; slug: string | null; hexColor: string | null } | null;
  numeric?: number | null;
  flag?: boolean | null;
  text?: string | null;
}
export interface RawMedia {
  alt: string;
  type: string;
  url: string;
}
export interface RawPricing {
  onSale: boolean | null;
  priceRange: { start: RawTaxed | null } | null;
  priceRangeUndiscounted: { start: RawTaxed | null } | null;
}
export interface RawVariantLite {
  id?: string;
  quantityAvailable: number | null;
  assignedAttributes: RawAssignedAttribute[];
}
export interface RawProductCard {
  id: string;
  slug: string;
  name: string;
  created?: string;
  media: RawMedia[] | null;
  pricing: RawPricing | null;
  metafield: string | null;
  productVariants: { edges: { node: RawVariantLite }[] } | null;
  assignedAttributes: RawAssignedAttribute[];
}
export interface RawVariant extends RawVariantLite {
  id: string;
  sku: string | null;
  name: string;
  pricing: { onSale: boolean | null; price: RawTaxed | null; priceUndiscounted: RawTaxed | null } | null;
}
export interface RawProduct {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  seoDescription: string | null;
  category: { id: string; slug: string } | null;
  metafield: string | null;
  summary: string | null;
  specs: string | null;
  media: RawMedia[] | null;
  pricing: RawPricing | null;
  assignedAttributes: RawAssignedAttribute[];
  productVariants: { edges: { node: RawVariant }[] } | null;
}
export interface RawCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  seoDescription: string | null;
  backgroundImage: { url: string; alt: string | null } | null;
  products: { totalCount: number | null } | null;
}
export interface RawCheckoutLine {
  id: string;
  quantity: number;
  unitPrice: RawTaxed;
  undiscountedUnitPrice: RawMoney;
  totalPrice: RawTaxed;
  variant: {
    id: string;
    name: string;
    sku: string | null;
    assignedAttributes: RawAssignedAttribute[];
    product: { id: string; slug: string; name: string; thumbnail: { url: string; alt: string | null } | null };
  };
}
export interface RawCheckout {
  id: string;
  email: string | null;
  quantity: number;
  voucherCode: string | null;
  discount: RawMoney | null;
  subtotalPrice: RawTaxed;
  shippingPrice: RawTaxed;
  totalPrice: RawTaxed;
  totalBalance: RawMoney;
  chargeStatus: string;
  authorizeStatus: string;
  deliveryMethod: { id?: string; name?: string } | null;
  shippingAddress: {
    firstName: string;
    lastName: string;
    streetAddress1: string;
    streetAddress2: string;
    city: string;
    postalCode: string;
    countryArea: string;
    phone: string | null;
    country: { code: string };
  } | null;
  lines: RawCheckoutLine[];
}
export interface RawShippingMethod {
  id: string;
  name: string;
  active: boolean;
  message: string | null;
  minimumDeliveryDays: number | null;
  maximumDeliveryDays: number | null;
  price: RawMoney;
}

// ---------------------------------------------------------------- helpers

export function toMinor(amount: number): number {
  // Decimals with at most 2 places (USD); toFixed avoids 0.1 + 0.2 style drift before rounding.
  return Math.round(Number(amount.toFixed(4)) * 100);
}

export function money(m: RawMoney | null | undefined, currency: string): Money {
  return { amount: m ? toMinor(m.amount) : 0, currency: m?.currency ?? currency };
}

/** EditorJS JSON (Saleor rich text) -> plain text paragraphs joined by blank lines. Inline HTML tags are stripped. */
export function richTextToPlain(json: string | null | undefined): string {
  if (!json) return "";
  try {
    const doc = JSON.parse(json) as { blocks?: { data?: { text?: string; items?: string[] } }[] };
    return (doc.blocks ?? [])
      .map((b) => b.data?.text ?? (b.data?.items ?? []).join("\n"))
      .map((t) => t.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim())
      .filter(Boolean)
      .join("\n\n");
  } catch {
    return "";
  }
}

/** Saleor thumbnail/media URLs are absolute (PUBLIC_URL); `rewrite` lets a deployment swap the origin if needed. */
export type UrlRewrite = (url: string) => string;
const identity: UrlRewrite = (u) => u;

export function toImage(m: { url: string; alt?: string | null }, fallbackAlt: string, size: number, rewrite: UrlRewrite = identity): Image {
  return { src: rewrite(m.url), alt: m.alt || fallbackAlt, width: size, height: size };
}

/** Units shown after numeric attribute values; slugs follow the seed (`<name>-h`, `<name>-w`). */
export function numericUnit(slug: string): string {
  if (slug.endsWith("-h")) return " h";
  if (slug.endsWith("-w")) return " W";
  return "";
}

/** Attribute label without the unit suffix in parentheses: "Battery life (h)" -> "Battery life". */
export function cleanLabel(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*$/, "");
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** Human value of an assigned attribute, or null when it has no value. */
export function attributeDisplay(a: RawAssignedAttribute): string | null {
  switch (a.attribute.inputType) {
    case "BOOLEAN":
      return a.flag == null ? null : a.flag ? "Yes" : "No";
    case "NUMERIC":
      return a.numeric == null ? null : `${formatNumber(a.numeric)}${numericUnit(a.attribute.slug)}`;
    case "MULTISELECT":
      return a.choices && a.choices.length ? a.choices.map((c) => c.name ?? "").join(", ") : null;
    case "SWATCH":
      return a.swatch?.name ?? null;
    case "DROPDOWN":
      return a.choice?.name ?? null;
    case "PLAIN_TEXT":
      return a.text ?? null;
    default:
      return null;
  }
}

/** Filter values an assigned attribute matches (facet value codes, see facets.ts). */
export function attributeFacetValues(a: RawAssignedAttribute): string[] {
  switch (a.attribute.inputType) {
    case "BOOLEAN":
      return a.flag == null ? [] : [a.flag ? "yes" : "no"];
    case "MULTISELECT":
      return (a.choices ?? []).map((c) => c.slug ?? "").filter(Boolean);
    case "SWATCH":
      return a.swatch?.slug ? [a.swatch.slug] : [];
    case "DROPDOWN":
      return a.choice?.slug ? [a.choice.slug] : [];
    default:
      return [];
  }
}

const KNOWN_BADGES: ProductBadge[] = ["new", "sale", "bestseller", "made-to-order", "seasonal", "chilled"];

export function toBadges(meta: string | null, onSale: boolean): ProductBadge[] {
  const fromMeta = (meta ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is ProductBadge => (KNOWN_BADGES as string[]).includes(s));
  const set = new Set<ProductBadge>(onSale ? ["sale", ...fromMeta] : fromMeta);
  return [...set];
}

function brandOf(attrs: RawAssignedAttribute[]): string | undefined {
  return attrs.find((a) => a.attribute.slug === "brand")?.choice?.name ?? undefined;
}

// ---------------------------------------------------------------- catalog

export function toCategory(c: RawCategory, rewrite: UrlRewrite = identity): Category {
  const cat: Category = {
    id: c.id,
    slug: c.slug,
    name: c.name,
    productCount: c.products?.totalCount ?? 0,
  };
  const description = c.seoDescription || richTextToPlain(c.description);
  if (description) cat.description = description;
  if (c.backgroundImage) cat.image = toImage(c.backgroundImage, c.name, 800, rewrite);
  return cat;
}

function swatchesOf(variants: RawVariantLite[]): { value: string; label: string; swatch?: string }[] {
  const seen = new Map<string, { value: string; label: string; swatch?: string }>();
  for (const v of variants) {
    for (const a of v.assignedAttributes) {
      if (a.attribute.inputType === "SWATCH" && a.swatch?.slug && !seen.has(a.swatch.slug)) {
        seen.set(a.swatch.slug, { value: a.swatch.slug, label: a.swatch.name ?? a.swatch.slug, ...(a.swatch.hexColor ? { swatch: a.swatch.hexColor } : {}) });
      }
    }
  }
  return [...seen.values()];
}

export function toSummary(p: RawProductCard, currency: string, rewrite: UrlRewrite = identity): ProductSummary {
  const variants = (p.productVariants?.edges ?? []).map((e) => e.node);
  const onSale = Boolean(p.pricing?.onSale);
  const price = money(p.pricing?.priceRange?.start?.gross, currency);
  const undiscounted = money(p.pricing?.priceRangeUndiscounted?.start?.gross, currency);
  const images = (p.media ?? []).filter((m) => m.type === "IMAGE").map((m) => toImage(m, p.name, 640, rewrite));
  const s: ProductSummary = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    images,
    price,
    badges: toBadges(p.metafield, onSale),
    swatches: swatchesOf(variants),
    inStock: variants.some((v) => (v.quantityAvailable ?? 0) > 0),
  };
  if (onSale && undiscounted.amount > price.amount) s.compareAtPrice = undiscounted;
  if (variants.length === 1 && variants[0]?.id) s.quickAddVariantId = variants[0].id;
  const brand = brandOf(p.assignedAttributes);
  if (brand) s.subtitle = brand;
  return s;
}

export function toProduct(p: RawProduct, currency: string, relatedIds: string[], rewrite: UrlRewrite = identity): Product {
  const variantsRaw = (p.productVariants?.edges ?? []).map((e) => e.node);
  // Variant attributes are the option axes (the public API does not expose the product type's selection flags; every
  // variant attribute of this catalog is a selection attribute: color, cable length).
  const selection = [
    ...new Map(
      variantsRaw.flatMap((v) => v.assignedAttributes.filter((a) => a.attribute.inputType === "SWATCH" || a.attribute.inputType === "DROPDOWN").map((a) => [a.attribute.slug, a.attribute] as const)),
    ).values(),
  ];

  const options: ProductOption[] = selection.map((attr) => {
    const values = new Map<string, { value: string; label: string; swatch?: string }>();
    for (const v of variantsRaw) {
      const a = v.assignedAttributes.find((x) => x.attribute.slug === attr.slug);
      if (!a) continue;
      if (a.swatch?.slug) values.set(a.swatch.slug, { value: a.swatch.slug, label: a.swatch.name ?? a.swatch.slug, ...(a.swatch.hexColor ? { swatch: a.swatch.hexColor } : {}) });
      else if (a.choice?.slug) values.set(a.choice.slug, { value: a.choice.slug, label: a.choice.name ?? a.choice.slug });
    }
    return { code: attr.slug, label: attr.name, display: attr.inputType === "SWATCH" ? "swatch" : "button", values: [...values.values()] };
  });

  const variants: Variant[] = variantsRaw.map((v) => {
    const opts: Record<string, string> = {};
    for (const o of options) {
      const a = v.assignedAttributes.find((x) => x.attribute.slug === o.code);
      const val = a?.swatch?.slug ?? a?.choice?.slug;
      if (val) opts[o.code] = val;
    }
    const price = money(v.pricing?.price?.gross, currency);
    const undiscounted = money(v.pricing?.priceUndiscounted?.gross, currency);
    const variant: Variant = { id: v.id, sku: v.sku ?? "", options: opts, price, inStock: (v.quantityAvailable ?? 0) > 0 };
    if (v.pricing?.onSale && undiscounted.amount > price.amount) variant.compareAtPrice = undiscounted;
    return variant;
  });

  // The public API returns only attributes visible in the storefront.
  const visible = p.assignedAttributes;
  const attrSpecs: ProductSpec[] = visible
    .map((a) => ({ label: cleanLabel(a.attribute.name), value: attributeDisplay(a) }))
    .filter((s): s is ProductSpec => s.value !== null);
  let extraSpecs: ProductSpec[] = [];
  try {
    extraSpecs = ((JSON.parse(p.specs ?? "[]") as [string, string][]) ?? []).map(([label, value]) => ({ label, value }));
  } catch {
    extraSpecs = [];
  }

  const attributes: ProductAttribute[] = visible.flatMap((a) =>
    attributeFacetValues(a).map((value) => ({
      code: a.attribute.slug,
      label: cleanLabel(a.attribute.name),
      value,
      valueLabel: a.attribute.inputType === "BOOLEAN" ? (value === "yes" ? "Yes" : "No") : (a.choices ?? []).find((c) => c.slug === value)?.name ?? a.choice?.name ?? a.swatch?.name ?? value,
    })),
  );

  const description = richTextToPlain(p.description);
  const product: Product = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    summary: p.summary || p.seoDescription || description.split("\n")[0] || "",
    description,
    categoryIds: p.category ? [p.category.id] : [],
    images: (p.media ?? []).filter((m) => m.type === "IMAGE").map((m) => toImage(m, p.name, 1200, rewrite)),
    options,
    variants,
    badges: toBadges(p.metafield, Boolean(p.pricing?.onSale)),
    specs: [...attrSpecs, ...extraSpecs],
    relatedIds,
  };
  if (attributes.length) product.attributes = attributes;
  return product;
}

// ---------------------------------------------------------------- cart

function optionsLabel(attrs: RawAssignedAttribute[]): string {
  return attrs
    .map((a) => attributeDisplay(a))
    .filter((v): v is string => Boolean(v))
    .join(" / ");
}

export function emptyCart(currency: string): Cart {
  const zero = { amount: 0, currency };
  return { id: "", lines: [], itemCount: 0, subtotal: zero, discount: zero, total: zero, couponCodes: [] };
}

export function toCart(c: RawCheckout, currency: string, rewrite: UrlRewrite = identity): Cart {
  const lines: CartLine[] = c.lines.map((l) => {
    const line: CartLine = {
      id: l.id,
      productId: l.variant.product.id,
      variantId: l.variant.id,
      slug: l.variant.product.slug,
      name: l.variant.product.name,
      optionsLabel: optionsLabel(l.variant.assignedAttributes),
      quantity: l.quantity,
      unitPrice: money(l.unitPrice.gross, currency),
      total: money(l.totalPrice.gross, currency),
    };
    if (l.variant.product.thumbnail) line.image = toImage(l.variant.product.thumbnail, l.variant.product.name, 256, rewrite);
    return line;
  });
  const cart: Cart = {
    id: c.id,
    lines,
    itemCount: c.quantity,
    subtotal: money(c.subtotalPrice.gross, currency),
    discount: money(c.discount, currency),
    total: money(c.totalPrice.gross, currency),
    couponCodes: c.voucherCode ? [c.voucherCode] : [],
  };
  if (c.deliveryMethod?.id) cart.shipping = money(c.shippingPrice.gross, currency);
  return cart;
}

export function toShippingMethod(m: RawShippingMethod, currency: string): ShippingMethod {
  const s: ShippingMethod = { id: m.id, label: m.name, price: money(m.price, currency), requiresPickupPoint: false };
  if (m.minimumDeliveryDays != null && m.maximumDeliveryDays != null) s.etaDays = [m.minimumDeliveryDays, m.maximumDeliveryDays];
  return s;
}

export type { Facet };
