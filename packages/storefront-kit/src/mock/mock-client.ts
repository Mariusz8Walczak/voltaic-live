import type { Capabilities, CheckoutInput, CommerceClient } from "../client.js";
import type {
  Cart,
  CartLine,
  Category,
  CheckoutStart,
  ContentPage,
  Customer,
  Facet,
  Money,
  OrderSummary,
  PaymentMethod,
  Post,
  Product,
  ProductPage,
  ProductQuery,
  ProductSummary,
  PickupPoint,
  PickupPointQuery,
  ShippingMethod,
} from "../types.js";
import { MOCK_PICKUP_POINTS, searchMockPickupPoints } from "./pickup-points.js";

export interface MockCatalog {
  currency: string;
  categories: Category[];
  products: Product[];
  pages: ContentPage[];
  posts: Post[];
  /** Free shipping threshold in minor units. */
  freeShippingFrom?: number;
  shippingMethods: ShippingMethod[];
  /** Shipping methods that never become free (e.g. own furniture transport). */
  alwaysPaidShipping?: string[];
  /** Language of the catalogue copy (names, facets, payment methods). Default Polish; drives name collation. */
  language?: string;
  /** "In stock" facet (code/value appear in listing URLs). Default Polish: dostepnosc=w-magazynie. */
  availabilityFacet?: { code: string; label: string; value: string; valueLabel: string };
  /** Payment methods offered at checkout. Default: Polish methods (Przelewy24, bank transfer). */
  paymentMethods?: PaymentMethod[];
}

const PL_AVAILABILITY = { code: "dostepnosc", label: "Dostępność", value: "w-magazynie", valueLabel: "Dostępne od ręki" };
const PL_PAYMENTS: PaymentMethod[] = [
  { id: "przelewy24", label: "Przelewy24 (BLIK, szybki przelew)", kind: "redirect" },
  { id: "bank-transfer", label: "Przelew tradycyjny", kind: "offline" },
];
/** Attribute codes shown as the product card subtitle (brand), per catalogue language. */
const BRAND_CODES = ["marka", "brand"];

const DEFAULT_CAPABILITIES: Capabilities = {
  wishlist: true,
  compare: false,
  reviews: true,
  coupons: true,
  customerAccounts: true,
  b2bPrices: false,
  checkout: "headless",
};

interface CartState {
  id: string;
  lines: { id: string; variantId: string; quantity: number }[];
  coupons: string[];
  shippingMethodId?: string;
  pickupPointId?: string;
}

/**
 * In-memory CommerceClient over fixture data. Used for component development,
 * tests and presets screenshots. Deterministic: ids come from counters.
 */
export class MockCommerceClient implements CommerceClient {
  readonly platform = "mock";
  readonly capabilities: Capabilities;
  private carts = new Map<string, CartState>();
  private cartSeq = 0;
  private lineSeq = 0;

  constructor(
    private readonly catalog: MockCatalog,
    capabilities: Partial<Capabilities> = {},
  ) {
    this.capabilities = { ...DEFAULT_CAPABILITIES, ...capabilities };
  }

  private get availability() {
    return this.catalog.availabilityFacet ?? PL_AVAILABILITY;
  }

  private get collation(): string {
    return this.catalog.language ?? "pl";
  }

  async listCategories(): Promise<Category[]> {
    return this.catalog.categories;
  }

  async getCategory(slug: string): Promise<Category | null> {
    return this.catalog.categories.find((c) => c.slug === slug) ?? null;
  }

  async getProduct(slug: string): Promise<Product | null> {
    return this.catalog.products.find((p) => p.slug === slug) ?? null;
  }

  async getProductsByIds(ids: string[]): Promise<ProductSummary[]> {
    return ids
      .map((id) => this.catalog.products.find((p) => p.id === id))
      .filter((p): p is Product => !!p)
      .map(toSummary);
  }

  private filterProducts(query: ProductQuery, ignoreFacet?: string): Product[] {
    let list = this.catalog.products;
    if (query.category) {
      const cat = this.catalog.categories.find((c) => c.slug === query.category);
      list = cat ? list.filter((p) => p.categoryIds.includes(cat.id)) : [];
    }
    if (query.search) {
      const q = query.search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q));
    }
    for (const [code, values] of Object.entries(query.filters ?? {})) {
      if (code === ignoreFacet || values.length === 0) continue;
      if (code === this.availability.code) {
        list = list.filter((p) => p.variants.some((v) => v.inStock));
        continue;
      }
      if (list.some((p) => p.attributes?.some((a) => a.code === code))) {
        list = list.filter((p) => p.attributes?.some((a) => a.code === code && values.includes(a.value)));
        continue;
      }
      list = list.filter((p) => p.variants.some((v) => values.includes(v.options[code] ?? "")));
    }
    return list;
  }

  async listProducts(query: ProductQuery): Promise<ProductPage> {
    const list = [...this.filterProducts(query)];
    const price = (p: Product) => minPrice(p).amount;
    switch (query.sort ?? "featured") {
      case "price-asc":
        list.sort((a, b) => price(a) - price(b) || a.id.localeCompare(b.id));
        break;
      case "price-desc":
        list.sort((a, b) => price(b) - price(a) || a.id.localeCompare(b.id));
        break;
      case "newest":
        list.sort((a, b) => Number(b.badges.includes("new")) - Number(a.badges.includes("new")) || b.id.localeCompare(a.id));
        break;
      case "name":
        list.sort((a, b) => a.name.localeCompare(b.name, this.collation));
        break;
      default:
        break;
    }
    const pageSize = query.pageSize ?? 12;
    const page = Math.max(1, query.page ?? 1);
    const start = (page - 1) * pageSize;
    return {
      items: list.slice(start, start + pageSize).map(toSummary),
      total: list.length,
      page,
      pageSize,
      pageCount: Math.max(1, Math.ceil(list.length / pageSize)),
    };
  }

  async getFacets(query: ProductQuery): Promise<Facet[]> {
    const optionDefs = new Map<string, Product["options"][number]>();
    for (const p of this.filterProducts({ ...query, filters: {} })) {
      for (const o of p.options) if (!optionDefs.has(o.code)) optionDefs.set(o.code, o);
    }
    const facets: Facet[] = [];
    for (const [code, def] of optionDefs) {
      const scoped = this.filterProducts(query, code);
      const values = def.values
        .map((v) => ({
          value: v.value,
          label: v.label,
          count: scoped.filter((p) => p.variants.some((x) => x.options[code] === v.value)).length,
          ...(v.swatch ? { swatch: v.swatch } : {}),
        }))
        .filter((v) => v.count > 0);
      if (values.length > 0) facets.push({ code, label: def.label, type: def.display === "swatch" ? "swatch" : "list", values });
    }
    const attrDefs = new Map<string, { label: string; values: Map<string, string> }>();
    for (const p of this.filterProducts({ ...query, filters: {} })) {
      for (const a of p.attributes ?? []) {
        const d = attrDefs.get(a.code) ?? { label: a.label, values: new Map<string, string>() };
        d.values.set(a.value, a.valueLabel);
        attrDefs.set(a.code, d);
      }
    }
    const attrFacets: Facet[] = [];
    for (const [code, def] of [...attrDefs].sort((x, y) => x[0].localeCompare(y[0]))) {
      const scoped = this.filterProducts(query, code);
      const values = [...def.values]
        .sort((x, y) => x[1].localeCompare(y[1], this.collation))
        .map(([value, label]) => ({ value, label, count: scoped.filter((p) => p.attributes?.some((a) => a.code === code && a.value === value)).length }))
        .filter((v) => v.count > 0);
      if (values.length > 0) attrFacets.push({ code, label: def.label, type: "list", values });
    }
    facets.unshift(...attrFacets);
    const av = this.availability;
    const inStock = this.filterProducts(query, av.code).filter((p) => p.variants.some((v) => v.inStock)).length;
    facets.push({ code: av.code, label: av.label, type: "list", values: [{ value: av.value, label: av.valueLabel, count: inStock }] });
    return facets;
  }

  // ---- cart ----

  private newCart(): CartState {
    this.cartSeq += 1;
    const c: CartState = { id: `cart-${this.cartSeq}`, lines: [], coupons: [] };
    this.carts.set(c.id, c);
    return c;
  }

  private state(cartId?: string): CartState {
    return (cartId && this.carts.get(cartId)) || this.newCart();
  }

  private findVariant(variantId: string) {
    for (const p of this.catalog.products) {
      const v = p.variants.find((x) => x.id === variantId);
      if (v) return { product: p, variant: v };
    }
    return null;
  }

  private shippingMethods(): ShippingMethod[] {
    return this.catalog.shippingMethods;
  }

  private view(s: CartState): Cart {
    const c = this.catalog.currency;
    const lines: CartLine[] = [];
    for (const l of s.lines) {
      const found = this.findVariant(l.variantId);
      if (!found) continue;
      const { product, variant } = found;
      const optionsLabel = product.options
        .map((o) => o.values.find((v) => v.value === variant.options[o.code])?.label)
        .filter(Boolean)
        .join(", ");
      const line: CartLine = {
        id: l.id,
        productId: product.id,
        variantId: variant.id,
        slug: product.slug,
        name: product.name,
        optionsLabel,
        quantity: l.quantity,
        unitPrice: variant.price,
        total: { amount: variant.price.amount * l.quantity, currency: c },
      };
      if (product.images[0]) line.image = product.images[0];
      lines.push(line);
    }
    const subtotal = lines.reduce((sum, l) => sum + l.total.amount, 0);
    const deposits = s.lines.reduce((sum, l) => sum + (this.findVariant(l.variantId)?.variant.deposit?.amount ?? 0) * l.quantity, 0);
    const discount = s.coupons.includes("WITAJ10") ? Math.round(subtotal * 0.1) : 0;
    const method = this.shippingMethods().find((m) => m.id === s.shippingMethodId);
    const free = this.catalog.freeShippingFrom !== undefined && subtotal >= this.catalog.freeShippingFrom;
    const paidAlways = (this.catalog.alwaysPaidShipping ?? []).includes(method?.id ?? "");
    const shipping: Money | undefined = method ? { amount: free && !paidAlways ? 0 : method.price.amount, currency: c } : undefined;
    const cart: Cart = {
      id: s.id,
      lines,
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: { amount: subtotal, currency: c },
      discount: { amount: discount, currency: c },
      total: { amount: subtotal - discount + deposits + (shipping?.amount ?? 0), currency: c },
      couponCodes: [...s.coupons],
    };
    if (deposits > 0) cart.deposits = { amount: deposits, currency: c };
    if (shipping) cart.shipping = shipping;
    if (this.catalog.freeShippingFrom !== undefined) cart.freeShippingThreshold = { amount: this.catalog.freeShippingFrom, currency: c };
    return cart;
  }

  async getCart(cartId?: string): Promise<Cart> {
    return this.view(this.state(cartId));
  }

  async addToCart(cartId: string | undefined, variantId: string, quantity: number): Promise<Cart> {
    const s = this.state(cartId);
    if (!this.findVariant(variantId)) throw new Error(`Unknown variant ${variantId}`);
    const existing = s.lines.find((l) => l.variantId === variantId);
    if (existing) existing.quantity += quantity;
    else {
      this.lineSeq += 1;
      s.lines.push({ id: `line-${this.lineSeq}`, variantId, quantity });
    }
    return this.view(s);
  }

  async updateLine(cartId: string, lineId: string, quantity: number): Promise<Cart> {
    const s = this.state(cartId);
    const line = s.lines.find((l) => l.id === lineId);
    if (line) line.quantity = Math.max(1, quantity);
    return this.view(s);
  }

  async removeLine(cartId: string, lineId: string): Promise<Cart> {
    const s = this.state(cartId);
    s.lines = s.lines.filter((l) => l.id !== lineId);
    return this.view(s);
  }

  async applyCoupon(cartId: string, code: string): Promise<Cart> {
    const s = this.state(cartId);
    const normalized = code.trim().toUpperCase();
    if (normalized === "WITAJ10" && !s.coupons.includes(normalized)) s.coupons.push(normalized);
    return this.view(s);
  }

  async getShippingMethods(_cartId?: string): Promise<ShippingMethod[]> {
    return this.shippingMethods();
  }

  async setShipping(cartId: string, methodId: string, pickupPointId?: string): Promise<Cart> {
    const s = this.state(cartId);
    s.shippingMethodId = methodId;
    if (pickupPointId !== undefined) s.pickupPointId = pickupPointId;
    return this.view(s);
  }

  async searchPickupPoints(query: PickupPointQuery): Promise<PickupPoint[]> {
    const method = this.shippingMethods().find((m) => m.id === query.methodId);
    return method?.requiresPickupPoint ? searchMockPickupPoints(query.text) : [];
  }

  async getPaymentMethods(_cartId?: string): Promise<PaymentMethod[]> {
    return this.catalog.paymentMethods ?? PL_PAYMENTS;
  }

  async startCheckout(cartId: string, input: CheckoutInput): Promise<CheckoutStart> {
    const s = this.state(cartId);
    if (!input.consents.terms) throw new Error("Terms not accepted");
    const method = this.shippingMethods().find((m) => m.id === input.shippingMethodId);
    if (method?.requiresPickupPoint) {
      const point = input.pickupPointId ?? s.pickupPointId;
      if (!point || !MOCK_PICKUP_POINTS.some((p) => p.id === point)) throw new Error("Pickup point required");
    }
    const orderId = `order-${s.id}`;
    this.carts.delete(s.id);
    return { kind: "next-step", step: "confirmation", orderId };
  }

  // ---- customer ----

  async login(): Promise<Customer | null> {
    return null;
  }

  async register(input: { email: string; firstName: string; lastName: string }): Promise<Customer> {
    return { id: "customer-1", email: input.email, firstName: input.firstName, lastName: input.lastName };
  }

  async getCustomer(): Promise<Customer | null> {
    return null;
  }

  async listOrders(): Promise<OrderSummary[]> {
    return [];
  }

  // ---- content ----

  async getPage(slug: string): Promise<ContentPage | null> {
    return this.catalog.pages.find((p) => p.slug === slug) ?? null;
  }

  async listPosts(limit = 3): Promise<Post[]> {
    return this.catalog.posts.slice(0, limit);
  }
}

function minPrice(p: Product): Money {
  return p.variants.reduce((min, v) => (v.price.amount < min.amount ? v.price : min), p.variants[0]!.price);
}

export function toSummary(p: Product): ProductSummary {
  const cheapest = p.variants.reduce((min, v) => (v.price.amount < min.price.amount ? v : min), p.variants[0]!);
  const swatchOpt = p.options.find((o) => o.display === "swatch");
  const s: ProductSummary = {
    id: p.id,
    slug: p.slug,
    name: p.name,
    images: p.images.slice(0, 2),
    price: cheapest.price,
    badges: p.badges,
    swatches: swatchOpt ? swatchOpt.values : [],
    inStock: p.variants.some((v) => v.inStock),
  };
  if (cheapest.compareAtPrice) s.compareAtPrice = cheapest.compareAtPrice;
  if (cheapest.lowestPrice30d) s.lowestPrice30d = cheapest.lowestPrice30d;
  if (cheapest.unitPrice) s.unitPrice = cheapest.unitPrice;
  if (p.variants.length === 1 && p.variants[0]!.inStock) s.quickAddVariantId = p.variants[0]!.id;
  const brand = p.attributes?.find((a) => BRAND_CODES.includes(a.code));
  if (brand) s.subtitle = brand.valueLabel;
  if (p.rating) s.rating = p.rating;
  return s;
}
