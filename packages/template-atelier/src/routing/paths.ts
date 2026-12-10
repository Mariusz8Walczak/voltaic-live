/**
 * Storefront URL paths per shop language - the single source for the shell's route config (starters/storefront/app/routes.ts),
 * every link the template renders (Urls in StorefrontContext), server redirects, canonicals and JSON-LD.
 *
 * Pure TypeScript, no React: the route config imports it at module load (`@ecomm/template-atelier/paths`).
 * Polish is the source table; adding a language = one more entry in `pathTables`. A shop's language is the language
 * subtag of shopConfig.locale; an unknown language falls back to Polish (same rule as the message catalogues).
 */

/** Route patterns in React Router syntax, without the leading slash. Params must be the same in every language. */
export interface RoutePatterns {
  category: `${string}/:slug`;
  search: string;
  product: `${string}/:slug`;
  cart: string;
  checkout: string;
  thankYou: `${string}/:orderId`;
  page: `${string}/:slug`;
  post: `${string}/:slug`;
  account: string;
  wishlist: string;
  /** JSON endpoints (not pages). */
  cartApi: string;
  pickupPointsApi: string;
}

/** Slugs of the standard content pages the template links to (footer, mobile menu, consent banner). */
export interface PageSlugs {
  about: string;
  contact: string;
  shippingReturns: string;
  terms: string;
  privacy: string;
}

export interface PathTable {
  routes: RoutePatterns;
  pages: PageSlugs;
}

const pl: PathTable = {
  routes: {
    category: "kategoria/:slug",
    search: "szukaj",
    product: "produkt/:slug",
    cart: "koszyk",
    checkout: "zamowienie",
    thankYou: "dziekujemy/:orderId",
    page: "strona/:slug",
    post: "blog/:slug",
    account: "konto",
    wishlist: "ulubione",
    cartApi: "api/cart",
    pickupPointsApi: "api/paczkomaty",
  },
  pages: { about: "o-nas", contact: "kontakt", shippingReturns: "dostawa-i-zwroty", terms: "regulamin", privacy: "polityka-prywatnosci" },
};

const en: PathTable = {
  routes: {
    category: "collections/:slug",
    search: "search",
    product: "products/:slug",
    cart: "cart",
    checkout: "checkout",
    thankYou: "thank-you/:orderId",
    page: "pages/:slug",
    post: "blog/:slug",
    account: "account",
    wishlist: "wishlist",
    cartApi: "api/cart",
    pickupPointsApi: "api/pickup-points",
  },
  pages: { about: "about", contact: "contact", shippingReturns: "shipping-returns", terms: "terms", privacy: "privacy" },
};

/** Path tables by language subtag. */
export const pathTables: Readonly<Record<string, PathTable>> = { en, pl };

function languageOf(locale: string): string {
  return (locale.split("-")[0] ?? "").toLowerCase();
}

/** Path table for a BCP 47 locale ("en-US" -> en); unknown languages get the Polish table. */
export function pathTableFor(locale: string): PathTable {
  return pathTables[languageOf(locale)] ?? pl;
}

/** Absolute path from a pattern: fill("produkt/:slug", { slug: "x" }) -> "/produkt/x". Values are inserted verbatim. */
export function fillPath(pattern: string, params: Record<string, string> = {}): string {
  return `/${pattern.replace(/:(\w+)/g, (_, k: string) => {
    const v = params[k];
    if (v === undefined) throw new Error(`Missing route param "${k}" for "${pattern}"`);
    return v;
  })}`;
}

/** Every URL the storefront links to, built from one path table. */
export interface Urls {
  home: string;
  category(slug: string): string;
  product(slug: string): string;
  page(slug: string): string;
  post(slug: string): string;
  search(q?: string): string;
  cart: string;
  checkout: string;
  thankYou(orderId: string): string;
  account: string;
  wishlist: string;
  cartApi: string;
  pickupPointsApi: string;
  /** Slugs of the standard content pages, for urls.page(urls.pages.about). */
  pages: PageSlugs;
}

export function urlsFor(locale: string): Urls {
  const { routes: r, pages } = pathTableFor(locale);
  const search = fillPath(r.search);
  return {
    home: "/",
    category: (slug) => fillPath(r.category, { slug }),
    product: (slug) => fillPath(r.product, { slug }),
    page: (slug) => fillPath(r.page, { slug }),
    post: (slug) => fillPath(r.post, { slug }),
    search: (q) => (q ? `${search}?q=${encodeURIComponent(q)}` : search),
    cart: fillPath(r.cart),
    checkout: fillPath(r.checkout),
    thankYou: (orderId) => fillPath(r.thankYou, { orderId }),
    account: fillPath(r.account),
    wishlist: fillPath(r.wishlist),
    cartApi: fillPath(r.cartApi),
    pickupPointsApi: fillPath(r.pickupPointsApi),
    pages,
  };
}
