import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from "react";
import type { Capabilities, Cart, Category } from "@ecomm/storefront-kit";
import { createTranslator, type Messages, type Translate } from "../i18n/index.js";
import { urlsFor, type Urls } from "../routing/paths.js";

/** Router-agnostic link. The shell passes its router's Link (React Router, Next...). */
export type LinkComponent = ComponentType<{
  to: string;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
  "aria-current"?: "page" | undefined;
  onClick?: () => void;
}>;

export interface CartActions {
  add(variantId: string, quantity: number): Promise<void>;
  update(lineId: string, quantity: number): Promise<void>;
  remove(lineId: string): Promise<void>;
  applyCoupon(code: string): Promise<void>;
}

export interface ShopIdentity {
  name: string;
  tagline?: string;
  announcement?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export type { Urls };

/** Polish URLs (the source language). A provider without `urls` uses the table of its locale (urlsFor). */
export const defaultUrls: Urls = urlsFor("pl-PL");

export interface ProductUsp {
  icon: "truck" | "return" | "shield" | "leaf";
  text: string;
}

export interface StorefrontValue {
  locale: string;
  currency: string;
  capabilities: Capabilities;
  shop: ShopIdentity;
  categories: Category[];
  cart: Cart | null;
  cartBusy: boolean;
  cartActions: CartActions;
  cartDrawerOpen: boolean;
  setCartDrawerOpen(open: boolean): void;
  Link: LinkComponent;
  urls: Urls;
  t: Translate;
  /** Component overrides from the shop repo (src/overrides/components.ts) - FR-011-06. */
  overrides: Partial<Record<string, ComponentType<any>>>;
  /** Short trust lines under add-to-cart; come from the preset (industry specific). */
  productUsps: ProductUsp[];
}

const Ctx = createContext<StorefrontValue | null>(null);

export interface StorefrontProviderProps extends Omit<StorefrontValue, "t" | "urls" | "overrides" | "productUsps"> {
  productUsps?: ProductUsp[];
  messages?: Partial<Messages>;
  urls?: Partial<Urls>;
  overrides?: StorefrontValue["overrides"];
  children: ReactNode;
}

export function StorefrontProvider({ messages, urls, overrides, productUsps, children, ...rest }: StorefrontProviderProps) {
  const t = useMemo(() => createTranslator(rest.locale, messages), [rest.locale, messages]);
  const value = useMemo<StorefrontValue>(
    () => ({ ...rest, t, urls: { ...urlsFor(rest.locale), ...urls }, overrides: overrides ?? {}, productUsps: productUsps ?? [] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rest.cart, rest.cartBusy, rest.cartDrawerOpen, rest.categories, rest.capabilities, rest.shop, rest.locale, rest.currency, t, urls, overrides, productUsps],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStorefront(): StorefrontValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStorefront must be used inside <StorefrontProvider>");
  return v;
}

/**
 * Wrap a template component so a shop can replace it by name without editing the template.
 */
export function overridable<P extends object>(name: string, Impl: ComponentType<P>): ComponentType<P> {
  function Overridable(props: P) {
    const ctx = useContext(Ctx);
    const Override = ctx?.overrides[name] as ComponentType<P> | undefined;
    return Override ? <Override {...props} /> : <Impl {...props} />;
  }
  Overridable.displayName = `Overridable(${name})`;
  return Overridable;
}
