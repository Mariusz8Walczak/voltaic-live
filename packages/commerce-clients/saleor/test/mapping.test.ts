import { describe, expect, it } from "vitest";
import { attributeWhere, buildWhere, countFacets, type AttributeMeta, type FacetDef, type FacetProduct } from "../src/facets.js";
import { richTextToPlain, toCart, toMinor, toProduct, toSummary, type RawAssignedAttribute, type RawCheckout, type RawProduct, type RawProductCard } from "../src/mapping.js";

const brand = (slug: string, name: string): RawAssignedAttribute => ({ attribute: { slug: "brand", name: "Brand", inputType: "DROPDOWN" }, choice: { slug, name } });
const anc = (v: boolean): RawAssignedAttribute => ({ attribute: { slug: "anc", name: "Active noise cancelling", inputType: "BOOLEAN" }, flag: v });
const power = (w: number): RawAssignedAttribute => ({ attribute: { slug: "charger-power-w", name: "Charging power (W)", inputType: "NUMERIC" }, numeric: w });
const color = (slug: string, name: string, hex: string): RawAssignedAttribute => ({ attribute: { slug: "color", name: "Color", inputType: "SWATCH" }, swatch: { slug, name, hexColor: hex } });
const usd = (amount: number) => ({ gross: { amount, currency: "USD" } });

const defs: FacetDef[] = [
  { code: "brand", kind: "choice" },
  { code: "anc", kind: "boolean" },
  { code: "charger-power-w", kind: "numeric", buckets: [{ value: "low", label: "Up to 30 W", max: 30 }, { value: "mid", label: "31–65 W", min: 30.01, max: 65 }, { value: "high", label: "Over 65 W", min: 65.01 }] },
  { code: "color", kind: "choice" },
  { code: "availability", kind: "availability" },
];
const meta = new Map<string, AttributeMeta>([
  ["brand", { slug: "brand", name: "Brand", inputType: "DROPDOWN", choices: [{ slug: "arcwave", name: "Arcwave", value: null }, { slug: "ohmline", name: "Ohmline", value: null }] }],
  ["color", { slug: "color", name: "Color", inputType: "SWATCH", choices: [{ slug: "graphite", name: "Graphite", value: "#333" }, { slug: "sand", name: "Sand", value: "#ddd" }] }],
]);
const products: FacetProduct[] = [
  { id: "1", attributes: [brand("arcwave", "Arcwave"), anc(true)], variants: [{ quantityAvailable: 5, attributes: [color("graphite", "Graphite", "#333")] }, { quantityAvailable: 0, attributes: [color("sand", "Sand", "#ddd")] }] },
  { id: "2", attributes: [brand("arcwave", "Arcwave"), anc(false)], variants: [{ quantityAvailable: 0, attributes: [] }] },
  { id: "3", attributes: [brand("ohmline", "Ohmline"), power(65)], variants: [{ quantityAvailable: 3, attributes: [] }] },
  { id: "4", attributes: [brand("ohmline", "Ohmline"), power(100)], variants: [{ quantityAvailable: 3, attributes: [] }] },
];

describe("money", () => {
  it("converts decimals to integer cents without float drift", () => {
    expect(toMinor(19.99)).toBe(1999);
    expect(toMinor(0.1 + 0.2)).toBe(30);
    expect(toMinor(249)).toBe(24900);
  });
});

describe("rich text", () => {
  it("flattens EditorJS paragraphs and strips inline tags", () => {
    expect(richTextToPlain(JSON.stringify({ blocks: [{ data: { text: "A <b>bold</b> claim" } }, { data: { text: "Second" } }] }))).toBe("A bold claim\n\nSecond");
    expect(richTextToPlain("not json")).toBe("");
  });
});

describe("facets", () => {
  it("counts disjunctively: a facet's own selection does not narrow its counts", () => {
    const facets = countFacets(products, defs, meta, { brand: ["arcwave"] });
    const brandFacet = facets.find((f) => f.code === "brand")!;
    expect(brandFacet.values.map((v) => [v.value, v.count])).toEqual([["arcwave", 2], ["ohmline", 2]]);
    const ancFacet = facets.find((f) => f.code === "anc")!;
    expect(ancFacet.values.map((v) => [v.value, v.count])).toEqual([["yes", 1], ["no", 1]]);
    // Power facet is narrowed by brand=arcwave (no arcwave product has a power rating) -> dropped.
    expect(facets.find((f) => f.code === "charger-power-w")).toBeUndefined();
  });

  it("buckets numeric values and reads variant attributes and stock", () => {
    const facets = countFacets(products, defs, meta, {});
    expect(facets.find((f) => f.code === "charger-power-w")!.values.map((v) => [v.value, v.count])).toEqual([["mid", 1], ["high", 1]]);
    expect(facets.find((f) => f.code === "color")!.values).toEqual([
      { value: "graphite", label: "Graphite", swatch: "#333", count: 1 },
      { value: "sand", label: "Sand", swatch: "#ddd", count: 1 },
    ]);
    expect(facets.find((f) => f.code === "color")!.type).toBe("swatch");
    expect(facets.find((f) => f.code === "availability")!.values[0]!.count).toBe(3);
  });

  it("builds Saleor where input: slugs oneOf, booleans, numeric range / oneOf, stock", () => {
    expect(attributeWhere(defs[1]!, ["yes", "no"])).toBeNull();
    expect(attributeWhere(defs[2]!, ["mid"])).toEqual({ slug: "charger-power-w", value: { numeric: { range: { gte: 30.01, lte: 65 } } } });
    expect(attributeWhere(defs[2]!, ["low", "high"], [25, 65, 100])).toEqual({ slug: "charger-power-w", value: { numeric: { oneOf: [25, 100] } } });
    expect(buildWhere({ category: { eq: "C1" } }, defs, { brand: ["ohmline", "arcwave"], availability: ["in-stock"] })).toEqual({
      category: { eq: "C1" },
      stockAvailability: "IN_STOCK",
      attributes: [{ slug: "brand", value: { slug: { oneOf: ["arcwave", "ohmline"] } } }],
    });
  });
});

describe("product mapping", () => {
  const raw: RawProduct = {
    id: "P1",
    slug: "quiet-700",
    name: "Quiet 700",
    description: JSON.stringify({ blocks: [{ data: { text: "Long description." } }] }),
    seoDescription: null,
    category: { id: "C1", slug: "headphones" },
    metafield: "bestseller",
    summary: "Short summary.",
    specs: JSON.stringify([["Codecs", "SBC, AAC"]]),
    media: [{ alt: "Front", type: "IMAGE", url: "http://api/thumb/1" }],
    pricing: { onSale: true, priceRange: { start: usd(249) }, priceRangeUndiscounted: { start: usd(299) } },
    assignedAttributes: [brand("arcwave", "Arcwave"), anc(true), { attribute: { slug: "battery-life-h", name: "Battery life (h)", inputType: "NUMERIC" }, numeric: 40 }],
    productVariants: {
      edges: [
        { node: { id: "V1", sku: "S1", name: "graphite", quantityAvailable: 4, assignedAttributes: [color("graphite", "Graphite", "#333")], pricing: { onSale: true, price: usd(249), priceUndiscounted: usd(299) } } },
        { node: { id: "V2", sku: "S2", name: "sand", quantityAvailable: 0, assignedAttributes: [color("sand", "Sand", "#ddd")], pricing: { onSale: true, price: usd(249), priceUndiscounted: usd(299) } } },
      ],
    },
  };

  it("derives options from variant attributes, sale prices from promotions, specs from attributes + metadata", () => {
    const p = toProduct(raw, "USD", ["P2"]);
    expect(p.options).toEqual([{ code: "color", label: "Color", display: "swatch", values: [{ value: "graphite", label: "Graphite", swatch: "#333" }, { value: "sand", label: "Sand", swatch: "#ddd" }] }]);
    expect(p.variants[0]).toMatchObject({ id: "V1", options: { color: "graphite" }, price: { amount: 24900 }, compareAtPrice: { amount: 29900 }, inStock: true });
    expect(p.variants[1]!.inStock).toBe(false);
    expect(p.badges).toEqual(["sale", "bestseller"]);
    expect(p.specs).toEqual([
      { label: "Brand", value: "Arcwave" },
      { label: "Active noise cancelling", value: "Yes" },
      { label: "Battery life", value: "40 h" },
      { label: "Codecs", value: "SBC, AAC" },
    ]);
    expect(p.summary).toBe("Short summary.");
    expect(p.description).toBe("Long description.");
  });

  it("maps a listing card with swatches, brand subtitle and quick add for single-variant products", () => {
    const card: RawProductCard = {
      id: "P3", slug: "charger", name: "Charger", media: [], metafield: null,
      pricing: { onSale: false, priceRange: { start: usd(49) }, priceRangeUndiscounted: { start: usd(49) } },
      productVariants: { edges: [{ node: { id: "V9", quantityAvailable: 2, assignedAttributes: [] } }] },
      assignedAttributes: [brand("ohmline", "Ohmline")],
    };
    expect(toSummary(card, "USD")).toMatchObject({ price: { amount: 4900, currency: "USD" }, quickAddVariantId: "V9", subtitle: "Ohmline", inStock: true, badges: [] });
  });
});

describe("cart mapping", () => {
  it("maps a Saleor checkout to the cart, shipping only once a method is chosen", () => {
    const c: RawCheckout = {
      id: "CH1", email: null, quantity: 2, voucherCode: null, discount: null,
      subtotalPrice: usd(98), shippingPrice: usd(0), totalPrice: usd(98), totalBalance: { amount: -98, currency: "USD" },
      chargeStatus: "NONE", authorizeStatus: "NONE", deliveryMethod: null, shippingAddress: null,
      lines: [{
        id: "L1", quantity: 2, unitPrice: usd(49), undiscountedUnitPrice: { amount: 49, currency: "USD" }, totalPrice: usd(98),
        variant: { id: "V1", name: "", sku: "S", assignedAttributes: [color("white", "White", "#fff")], product: { id: "P", slug: "charger", name: "Charger", thumbnail: null } },
      }],
    };
    const cart = toCart(c, "USD");
    expect(cart).toMatchObject({ id: "CH1", itemCount: 2, subtotal: { amount: 9800 }, total: { amount: 9800 } });
    expect(cart.shipping).toBeUndefined();
    expect(cart.lines[0]).toMatchObject({ optionsLabel: "White", unitPrice: { amount: 4900 }, total: { amount: 9800 } });
  });
});
