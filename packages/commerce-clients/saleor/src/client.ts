/**
 * CommerceClient for Saleor 3.23 (GraphQL) - storefront-kit interface v1 plus the Saleor checkout/payment extension
 * (`SaleorCheckout`) used by our own headless checkout with the Stripe payments app.
 *
 * - Catalogue: categories, `products(channel, where, search, sortBy)`, product by slug; prices from channel `pricing`
 *   (catalogue promotions included), stock from `quantityAvailable`.
 * - Facets: see facets.ts (disjunctive counts in memory for <= 100 products, aliased totalCount otherwise).
 * - Cart: a Saleor checkout; Cart.id = checkout id (the storefront keeps it in an httpOnly cookie).
 * - Accounts, blog, pickup points: not used by this shop (capabilities say so).
 * Server-only: runs in the SSR process, never in the browser.
 */
import type {
  Capabilities,
  Cart,
  Category,
  CheckoutInput,
  CheckoutStart,
  CommerceClient,
  ContentPage,
  Customer,
  Facet,
  OrderSummary,
  PaymentMethod,
  PickupPoint,
  PickupPointQuery,
  Post,
  Product,
  ProductPage,
  ProductQuery,
  ProductSummary,
  ShippingMethod,
  SortKey,
} from "@ecomm/storefront-kit";
import {
  aliasedCountQuery,
  buildWhere,
  candidateValues,
  countFacets,
  facetLabel,
  facetType,
  numbersByAttribute,
  type AttributeMeta,
  type FacetDef,
  type FacetProduct,
  type Filters,
  type WhereInput,
} from "./facets.js";
import {
  emptyCart,
  richTextToPlain,
  toCart,
  toCategory,
  toProduct,
  toShippingMethod,
  toSummary,
  type RawAssignedAttribute,
  type RawCategory,
  type RawCheckout,
  type RawProduct,
  type RawProductCard,
  type RawShippingMethod,
  type UrlRewrite,
} from "./mapping.js";
import * as Q from "./queries.js";

export interface SaleorClientConfig {
  /** GraphQL endpoint as seen from the SSR server, e.g. http://api:8000/graphql/ */
  apiUrl: string;
  channel: string;
  currency: string;
  /** Facets shown on listings, in order. */
  facets: FacetDef[];
  /** Optional rewrite of media URLs (e.g. internal -> public origin). */
  rewriteMediaUrl?: UrlRewrite;
  fetch?: typeof fetch;
  /**
   * Extra request headers. Behind a TLS-terminating proxy Saleor (https PUBLIC_URL) redirects plain HTTP to HTTPS;
   * internal callers send `x-forwarded-proto: https` to say the public hop is already encrypted.
   */
  headers?: Record<string, string>;
  /** Cache TTL for categories / attribute metadata, ms. */
  cacheTtlMs?: number;
}

export class SaleorError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly field?: string | null,
  ) {
    super(message);
    this.name = "SaleorError";
  }
}

interface MutationError {
  field: string | null;
  message: string | null;
  code: string;
}

/** Shopper-facing messages for checkout error codes (Saleor messages are developer-facing). */
const CHECKOUT_MESSAGES: Record<string, string> = {
  INSUFFICIENT_STOCK: "Sorry, we don't have that many in stock.",
  PRODUCT_NOT_PUBLISHED: "This product is no longer available.",
  PRODUCT_UNAVAILABLE_FOR_PURCHASE: "This product can't be purchased right now.",
  QUANTITY_GREATER_THAN_LIMIT: "That's more than we can sell in one order.",
  NOT_FOUND: "Your cart has expired. Please add the items again.",
  INVALID: "Please check the highlighted information.",
  REQUIRED: "Please fill in all required fields.",
  INVALID_SHIPPING_METHOD: "Please choose a shipping method.",
  SHIPPING_METHOD_NOT_SET: "Please choose a shipping method.",
  EMAIL_NOT_SET: "Please enter your email address.",
  BILLING_ADDRESS_NOT_SET: "Please enter your address.",
  CHECKOUT_NOT_FULLY_PAID: "The payment has not been completed yet.",
  VOUCHER_NOT_APPLICABLE: "This code can't be used for this cart.",
};

export function shopperMessage(e: MutationError): string {
  return CHECKOUT_MESSAGES[e.code] ?? e.message ?? "Something went wrong. Please try again.";
}

type Cached<T> = { at: number; value: Promise<T> };

/** Saleor-specific checkout steps used by the storefront's own checkout (not part of CommerceClient v1). */
export interface SaleorCheckout {
  getCheckout(checkoutId: string): Promise<RawCheckout | null>;
  updateContact(checkoutId: string, input: ContactInput): Promise<void>;
  listPaymentGateways(checkoutId: string): Promise<{ id: string; name: string }[]>;
  initializeTransaction(checkoutId: string, gatewayId: string, data: Record<string, unknown>, idempotencyKey: string): Promise<TransactionResult>;
  processTransaction(transactionId: string, data?: Record<string, unknown>): Promise<TransactionResult>;
  completeCheckout(checkoutId: string): Promise<CompletedOrder>;
  initializeGateway(checkoutId: string, gatewayId: string): Promise<GatewayConfig>;
  setCheckoutMetadata(checkoutId: string, items: Record<string, string>): Promise<void>;
}

/** Result of `paymentGatewayInitialize` for one payment app. */
export interface GatewayConfig {
  /** True when the app answered with usable config (e.g. a Stripe publishable key) and no errors. */
  available: boolean;
  data: Record<string, unknown> | null;
  error: string | null;
}

export interface ContactInput {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  streetAddress1: string;
  streetAddress2?: string;
  city: string;
  postalCode: string;
  countryArea: string;
  country: string;
}

export interface TransactionResult {
  transactionId: string | null;
  eventType: string | null;
  eventMessage: string | null;
  pspReference: string | null;
  /** Data returned by the payment app (e.g. Stripe client secret, publishable key). */
  data: unknown;
}

export interface CompletedOrder {
  id: string;
  number: string;
  token: string;
  status: string;
  chargeStatus: string;
  total: { amount: number; currency: string };
  email: string | null;
}

export class SaleorCommerceClient implements CommerceClient, SaleorCheckout {
  readonly platform = "saleor";
  readonly capabilities: Capabilities = {
    wishlist: false,
    compare: false,
    reviews: false,
    coupons: false,
    customerAccounts: false,
    b2bPrices: false,
    checkout: "headless",
    pricesIncludeTax: false,
  };

  private readonly fetchImpl: typeof fetch;
  private readonly ttl: number;
  private categoriesCache?: Cached<Category[]>;
  private attributesCache?: Cached<Map<string, AttributeMeta>>;
  private readonly baseSetCache = new Map<string, Cached<{ total: number; products: FacetProduct[] }>>();

  constructor(private readonly cfg: SaleorClientConfig) {
    this.fetchImpl = cfg.fetch ?? fetch;
    this.ttl = cfg.cacheTtlMs ?? 30_000;
  }

  // ---------------------------------------------------------------- transport

  async gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const res = await this.fetchImpl(this.cfg.apiUrl, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", ...this.cfg.headers },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok && !res.headers.get("content-type")?.includes("application/json")) {
      throw new SaleorError(`Saleor HTTP ${res.status}`);
    }
    const body = (await res.json()) as { data?: T; errors?: { message: string; extensions?: { exception?: { code?: string } } }[] };
    if (body.errors?.length) {
      const e = body.errors[0]!;
      throw new SaleorError(e.message, e.extensions?.exception?.code);
    }
    if (!body.data) throw new SaleorError("Saleor returned no data");
    return body.data;
  }

  private cached<T>(slot: Cached<T> | undefined, load: () => Promise<T>, set: (c: Cached<T>) => void): Promise<T> {
    if (slot && Date.now() - slot.at < this.ttl) return slot.value;
    const value = load();
    set({ at: Date.now(), value });
    value.catch(() => set({ at: 0, value })); // never cache failures
    return value;
  }

  private get rewrite(): UrlRewrite {
    return this.cfg.rewriteMediaUrl ?? ((u) => u);
  }

  // ---------------------------------------------------------------- catalogue

  listCategories(): Promise<Category[]> {
    return this.cached(
      this.categoriesCache,
      async () => {
        const d = await this.gql<{ categories: { edges: { node: RawCategory }[] } }>(Q.Q_CATEGORIES, { channel: this.cfg.channel });
        // Empty categories (e.g. Saleor's built-in "Default Category") are hidden from navigation.
        return d.categories.edges.map((e) => toCategory(e.node, this.rewrite)).filter((c) => c.productCount > 0);
      },
      (c) => (this.categoriesCache = c),
    );
  }

  async getCategory(slug: string): Promise<Category | null> {
    return (await this.listCategories()).find((c) => c.slug === slug) ?? null;
  }

  private attributeMeta(): Promise<Map<string, AttributeMeta>> {
    return this.cached(
      this.attributesCache,
      async () => {
        const slugs = this.cfg.facets.filter((f) => f.kind !== "availability").map((f) => f.code);
        const d = await this.gql<{ attributes: { edges: { node: { slug: string; name: string; inputType: string; choices: { edges: { node: { slug: string; name: string; value: string | null } }[] } | null } }[] } }>(
          Q.Q_FACET_ATTRIBUTES,
          { slugs },
        );
        return new Map(
          d.attributes.edges.map(({ node }) => [node.slug, { slug: node.slug, name: node.name, inputType: node.inputType, choices: (node.choices?.edges ?? []).map((e) => e.node) }]),
        );
      },
      (c) => (this.attributesCache = c),
    );
  }

  private async baseWhere(query: ProductQuery): Promise<WhereInput | null> {
    if (!query.category) return {};
    const cat = await this.getCategory(query.category);
    return cat ? { category: { eq: cat.id } } : null;
  }

  /** Category/search result without facet filters - the set facets are counted over (cached briefly). */
  private baseSet(where: WhereInput, search: string | undefined): Promise<{ total: number; products: FacetProduct[] }> {
    const key = JSON.stringify([where, search ?? ""]);
    const hit = this.baseSetCache.get(key);
    return this.cached(
      hit,
      async () => {
        type Node = { id: string; assignedAttributes: RawAssignedAttribute[]; productVariants: { edges: { node: { quantityAvailable: number | null; assignedAttributes: RawAssignedAttribute[] } }[] } | null };
        const d = await this.gql<{ products: { totalCount: number; edges: { node: Node }[] } }>(Q.Q_FACET_BASE, {
          channel: this.cfg.channel,
          where,
          search: search || null,
        });
        return {
          total: d.products.totalCount,
          products: d.products.edges.map(({ node }) => ({
            id: node.id,
            attributes: node.assignedAttributes,
            variants: (node.productVariants?.edges ?? []).map((e) => ({ quantityAvailable: e.node.quantityAvailable, attributes: e.node.assignedAttributes })),
          })),
        };
      },
      (c) => {
        if (this.baseSetCache.size > 200) this.baseSetCache.clear();
        this.baseSetCache.set(key, c);
      },
    );
  }

  private sortBy(sort: SortKey | undefined, search: string | undefined): { field: string; direction: "ASC" | "DESC" } {
    switch (sort) {
      case "price-asc":
        return { field: "MINIMAL_PRICE", direction: "ASC" };
      case "price-desc":
        return { field: "MINIMAL_PRICE", direction: "DESC" };
      case "newest":
        return { field: "CREATED_AT", direction: "DESC" };
      case "name":
        return { field: "NAME", direction: "ASC" };
      default:
        // "featured": search relevance when searching, otherwise the merchandised seed order.
        return search ? { field: "RANK", direction: "DESC" } : { field: "CREATED_AT", direction: "ASC" };
    }
  }

  async listProducts(query: ProductQuery): Promise<ProductPage> {
    const pageSize = Math.min(Math.max(query.pageSize ?? 12, 1), 100);
    const page = Math.max(query.page ?? 1, 1);
    const base = await this.baseWhere(query);
    if (!base) return { items: [], total: 0, page, pageSize, pageCount: 0 };
    const filters: Filters = query.filters ?? {};
    const needsNumbers = this.cfg.facets.some((f) => f.kind === "numeric" && (filters[f.code]?.length ?? 0) > 1);
    const known = needsNumbers ? numbersByAttribute((await this.baseSet(base, query.search)).products, this.cfg.facets) : {};
    const where = buildWhere(base, this.cfg.facets, filters, undefined, known);
    // Saleor paginates with cursors; page N of a <= 100-item window is a slice of `first: N * pageSize`.
    const first = Math.min(page * pageSize, 100);
    const d = await this.gql<{ products: { totalCount: number; edges: { node: RawProductCard }[] } }>(Q.Q_PRODUCTS, {
      channel: this.cfg.channel,
      first,
      where,
      search: query.search || null,
      sortBy: this.sortBy(query.sort, query.search),
    });
    const total = d.products.totalCount;
    const items = d.products.edges.slice((page - 1) * pageSize, page * pageSize).map((e) => toSummary(e.node, this.cfg.currency, this.rewrite));
    return { items, total, page, pageSize, pageCount: Math.ceil(Math.min(total, 100) / pageSize) };
  }

  async getFacets(query: ProductQuery): Promise<Facet[]> {
    const base = await this.baseWhere(query);
    if (!base) return [];
    const filters: Filters = query.filters ?? {};
    const [meta, set] = await Promise.all([this.attributeMeta(), this.baseSet(base, query.search)]);
    if (set.total <= set.products.length) return countFacets(set.products, this.cfg.facets, meta, filters);
    // Large base set: exact counts from Saleor, one aliased request.
    const known = numbersByAttribute(set.products, this.cfg.facets);
    const { query: doc, variables, keys } = aliasedCountQuery(this.cfg.facets, meta, base, filters, known);
    const d = await this.gql<Record<string, { totalCount: number }>>(doc, { channel: this.cfg.channel, search: query.search || null, ...variables });
    return this.cfg.facets
      .map((def): Facet => {
        const m = meta.get(def.code);
        const selected = filters[def.code] ?? [];
        const values = candidateValues(def, m)
          .map((v) => ({ ...v, count: d[keys.find((k) => k.code === def.code && k.value === v.value)!.alias]?.totalCount ?? 0 }))
          .filter((v) => v.count > 0 || selected.includes(v.value));
        return { code: def.code, label: facetLabel(def, m), type: facetType(def, m), values };
      })
      .filter((f) => f.values.length > 0);
  }

  async getProductsByIds(ids: string[]): Promise<ProductSummary[]> {
    if (!ids.length) return [];
    const d = await this.gql<{ products: { edges: { node: RawProductCard }[] } }>(Q.Q_PRODUCTS, {
      channel: this.cfg.channel,
      first: Math.min(ids.length, 100),
      where: { ids },
    });
    const byId = new Map(d.products.edges.map((e) => [e.node.id, toSummary(e.node, this.cfg.currency, this.rewrite)]));
    return ids.map((id) => byId.get(id)).filter((p): p is ProductSummary => p !== undefined);
  }

  async getProduct(slug: string): Promise<Product | null> {
    const d = await this.gql<{ product: RawProduct | null }>(Q.Q_PRODUCT, { slug, channel: this.cfg.channel });
    if (!d.product) return null;
    let related: string[] = [];
    if (d.product.category) {
      const r = await this.gql<{ products: { edges: { node: { id: string } }[] } }>(
        `query Related($channel: String!, $where: ProductWhereInput) { products(first: 5, channel: $channel, where: $where) { edges { node { id } } } }`,
        { channel: this.cfg.channel, where: { category: { eq: d.product.category.id } } },
      );
      related = r.products.edges.map((e) => e.node.id).filter((id) => id !== d.product!.id).slice(0, 4);
    }
    return toProduct(d.product, this.cfg.currency, related, this.rewrite);
  }

  // ---------------------------------------------------------------- cart

  async getCheckout(checkoutId: string): Promise<RawCheckout | null> {
    try {
      return (await this.gql<{ checkout: RawCheckout | null }>(Q.Q_CHECKOUT, { id: checkoutId })).checkout;
    } catch (e) {
      // A completed checkout is deleted; malformed ids raise GraphQL errors. Both mean "no cart".
      if (e instanceof SaleorError) return null;
      throw e;
    }
  }

  async getCart(cartId?: string): Promise<Cart> {
    if (!cartId) return emptyCart(this.cfg.currency);
    const c = await this.getCheckout(cartId);
    return c ? toCart(c, this.cfg.currency, this.rewrite) : emptyCart(this.cfg.currency);
  }

  private async mutateCart(name: string, query: string, variables: Record<string, unknown>): Promise<Cart> {
    const d = await this.gql<Record<string, { checkout: RawCheckout | null; errors: MutationError[] }>>(query, variables);
    const payload = d[name]!;
    if (payload.errors.length) {
      const e = payload.errors[0]!;
      throw new SaleorError(shopperMessage(e), e.code, e.field);
    }
    return toCart(payload.checkout!, this.cfg.currency, this.rewrite);
  }

  async addToCart(cartId: string | undefined, variantId: string, quantity: number): Promise<Cart> {
    const lines = [{ variantId, quantity }];
    if (cartId && (await this.getCheckout(cartId))) {
      return this.mutateCart("checkoutLinesAdd", Q.M_LINES_ADD, { id: cartId, lines });
    }
    return this.mutateCart("checkoutCreate", Q.M_CHECKOUT_CREATE, { channel: this.cfg.channel, lines });
  }

  updateLine(cartId: string, lineId: string, quantity: number): Promise<Cart> {
    if (quantity <= 0) return this.removeLine(cartId, lineId);
    return this.mutateCart("checkoutLinesUpdate", Q.M_LINES_UPDATE, { id: cartId, lines: [{ lineId, quantity }] });
  }

  removeLine(cartId: string, lineId: string): Promise<Cart> {
    return this.mutateCart("checkoutLinesDelete", Q.M_LINES_DELETE, { id: cartId, linesIds: [lineId] });
  }

  applyCoupon(cartId: string, code: string): Promise<Cart> {
    return this.mutateCart("checkoutAddPromoCode", Q.M_PROMO_CODE, { id: cartId, code });
  }

  // ---------------------------------------------------------------- checkout

  private async checkErrors(payload: { errors: MutationError[] } | undefined): Promise<void> {
    const e = payload?.errors[0];
    if (e) throw new SaleorError(shopperMessage(e), e.code, e.field);
  }

  async updateContact(checkoutId: string, input: ContactInput): Promise<void> {
    const d1 = await this.gql<{ checkoutEmailUpdate: { errors: MutationError[] } }>(Q.M_EMAIL_UPDATE, { id: checkoutId, email: input.email });
    await this.checkErrors(d1.checkoutEmailUpdate);
    const address = {
      firstName: input.firstName,
      lastName: input.lastName,
      streetAddress1: input.streetAddress1,
      streetAddress2: input.streetAddress2 ?? "",
      city: input.city,
      postalCode: input.postalCode,
      countryArea: input.countryArea,
      country: input.country,
      ...(input.phone ? { phone: input.phone } : {}),
    };
    const d2 = await this.gql<{ checkoutShippingAddressUpdate: { errors: MutationError[] }; checkoutBillingAddressUpdate: { errors: MutationError[] } }>(
      Q.M_ADDRESS_UPDATE,
      { id: checkoutId, address },
    );
    await this.checkErrors(d2.checkoutShippingAddressUpdate);
    await this.checkErrors(d2.checkoutBillingAddressUpdate);
  }

  async getShippingMethods(cartId: string): Promise<ShippingMethod[]> {
    const d = await this.gql<{ checkout: { shippingAddress: unknown; shippingMethods: RawShippingMethod[] } | null }>(Q.Q_SHIPPING_METHODS, { id: cartId });
    // Saleor lists methods only once a shipping address is known.
    if (!d.checkout?.shippingAddress) return [];
    return d.checkout.shippingMethods.filter((m) => m.active).map((m) => toShippingMethod(m, this.cfg.currency));
  }

  async setShipping(cartId: string, methodId: string): Promise<Cart> {
    const d = await this.gql<{ checkoutDeliveryMethodUpdate: { errors: MutationError[] } }>(Q.M_DELIVERY_METHOD, { id: cartId, methodId });
    await this.checkErrors(d.checkoutDeliveryMethodUpdate);
    return this.getCart(cartId);
  }

  async searchPickupPoints(_query: PickupPointQuery): Promise<PickupPoint[]> {
    return [];
  }

  async listPaymentGateways(checkoutId: string): Promise<{ id: string; name: string }[]> {
    const d = await this.gql<{ checkout: { availablePaymentGateways: { id: string; name: string; currencies: string[] }[] } | null }>(Q.Q_PAYMENT_GATEWAYS, { id: checkoutId });
    return (d.checkout?.availablePaymentGateways ?? []).filter((g) => g.currencies.includes(this.cfg.currency)).map(({ id, name }) => ({ id, name }));
  }

  async getPaymentMethods(cartId: string): Promise<PaymentMethod[]> {
    return (await this.listPaymentGateways(cartId)).map((g) => ({ id: g.id, label: g.name, kind: "redirect" as const }));
  }

  async initializeTransaction(checkoutId: string, gatewayId: string, data: Record<string, unknown>, idempotencyKey: string): Promise<TransactionResult> {
    type P = { transaction: { id: string } | null; transactionEvent: { type: string; message: string; pspReference: string } | null; data: unknown; errors: MutationError[] };
    const d = await this.gql<{ transactionInitialize: P }>(Q.M_TRANSACTION_INITIALIZE, { id: checkoutId, gatewayId, data, idempotencyKey });
    const p = d.transactionInitialize;
    await this.checkErrors(p);
    return { transactionId: p.transaction?.id ?? null, eventType: p.transactionEvent?.type ?? null, eventMessage: p.transactionEvent?.message ?? null, pspReference: p.transactionEvent?.pspReference ?? null, data: p.data };
  }

  async processTransaction(transactionId: string, data?: Record<string, unknown>): Promise<TransactionResult> {
    type P = { transaction: { id: string } | null; transactionEvent: { type: string; message: string; pspReference: string } | null; data: unknown; errors: MutationError[] };
    const d = await this.gql<{ transactionProcess: P }>(Q.M_TRANSACTION_PROCESS, { id: transactionId, data: data ?? null });
    const p = d.transactionProcess;
    await this.checkErrors(p);
    return { transactionId: p.transaction?.id ?? null, eventType: p.transactionEvent?.type ?? null, eventMessage: p.transactionEvent?.message ?? null, pspReference: p.transactionEvent?.pspReference ?? null, data: p.data };
  }

  async completeCheckout(checkoutId: string): Promise<CompletedOrder> {
    type O = { id: string; number: string; token: string; status: string; chargeStatus: string; total: { gross: { amount: number; currency: string } }; userEmail: string | null };
    const d = await this.gql<{ checkoutComplete: { order: O | null; errors: MutationError[] } }>(Q.M_CHECKOUT_COMPLETE, { id: checkoutId });
    await this.checkErrors(d.checkoutComplete);
    const o = d.checkoutComplete.order;
    if (!o) throw new SaleorError("Order was not created.");
    return { id: o.id, number: o.number, token: o.token, status: o.status, chargeStatus: o.chargeStatus, total: o.total.gross, email: o.userEmail };
  }

  async initializeGateway(checkoutId: string, gatewayId: string): Promise<GatewayConfig> {
    type P = { gatewayConfigs: { id: string; data: Record<string, unknown> | null; errors: MutationError[] }[] | null; errors: MutationError[] };
    const d = await this.gql<{ paymentGatewayInitialize: P }>(Q.M_GATEWAY_INITIALIZE, { id: checkoutId, gatewayId });
    const p = d.paymentGatewayInitialize;
    if (p.errors.length) return { available: false, data: null, error: p.errors[0]!.message ?? p.errors[0]!.code };
    const cfg = p.gatewayConfigs?.find((g) => g.id === gatewayId);
    if (!cfg) return { available: false, data: null, error: "Payment app is not installed" };
    const appError = typeof cfg.data?.error === "string" ? cfg.data.error : null;
    const error = cfg.errors[0]?.message ?? appError;
    return { available: !error && cfg.data !== null, data: cfg.data, error };
  }

  async setCheckoutMetadata(checkoutId: string, items: Record<string, string>): Promise<void> {
    const input = Object.entries(items).map(([key, value]) => ({ key, value }));
    const d = await this.gql<{ updateMetadata: { errors: MutationError[] } }>(Q.M_UPDATE_METADATA, { id: checkoutId, input });
    await this.checkErrors(d.updateMetadata);
  }

  /** Interface v1 entry point. Payment on Saleor is a client-side step (Stripe Payment Element), see the storefront checkout route. */
  async startCheckout(_cartId: string, _input: CheckoutInput): Promise<CheckoutStart> {
    throw new SaleorError("Use the Saleor checkout flow (updateContact -> setShipping -> initializeTransaction -> processTransaction -> completeCheckout).");
  }

  // ---------------------------------------------------------------- not used by this shop

  async login(): Promise<Customer | null> {
    return null;
  }
  async register(): Promise<Customer> {
    throw new SaleorError("Customer accounts are not enabled in this shop.");
  }
  async getCustomer(): Promise<Customer | null> {
    return null;
  }
  async listOrders(): Promise<OrderSummary[]> {
    return [];
  }

  async getPage(slug: string): Promise<ContentPage | null> {
    const d = await this.gql<{ page: { slug: string; title: string; content: string | null } | null }>(Q.Q_PAGE, { slug });
    return d.page ? { slug: d.page.slug, title: d.page.title, body: richTextToPlain(d.page.content) } : null;
  }

  async listPosts(): Promise<Post[]> {
    return [];
  }
}
