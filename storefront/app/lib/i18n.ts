import { createTranslator, getPreset } from "@ecomm/template-atelier";
import { shopConfig } from "./shop.config";

const base = getPreset(shopConfig.preset, shopConfig.locale);

/** Shop-specific copy on top of the preset (honest about what this demo does and doesn't do). */
const shopMessages: Record<string, string> = {
  "consent.title": "Cookies in this demo",
  "consent.body": "This store sets only essential cookies: your cart and checkout session. There are no analytics or advertising cookies.",
  "consent.accept": "OK",
  "consent.reject": "Essential only",
  "product.shippingBody": "Standard shipping takes 3–5 business days, Express 2 business days. This is a demo store: nothing ships.",
};

/** The preset with shopper-facing copy in the shop language (shopConfig.locale). */
export const preset = {
  ...base,
  messages: { ...base.messages, ...shopMessages },
  headerLinks: [
    { label: "New arrivals", href: "/search?sort=newest" },
    { label: "Shipping & returns", href: "/pages/shipping-returns" },
  ],
};

/** Translator for code outside <StorefrontProvider> (meta titles, server errors): same catalogue and preset copy. */
export const t = createTranslator(shopConfig.locale, preset.messages);
