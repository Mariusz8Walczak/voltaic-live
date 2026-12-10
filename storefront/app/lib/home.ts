import heroImage from "./hero-image.json";
import type { HomeSectionConfig } from "@ecomm/template-atelier";

/**
 * Home page of Voltaic Supply (replaces the preset's mock-catalogue home). Product carousels read live from Saleor;
 * no reviews, testimonials or newsletter: this demo has no data for them and shows nothing it can't back up.
 */
export const home: HomeSectionConfig[] = [
  {
    type: "hero",
    layout: "full",
    eyebrow: "Spec sheet first",
    title: "Arcwave Quiet 700. 40 hours of quiet.",
    text: "Adaptive ANC, LDAC and multipoint Bluetooth, with every spec on the page before you buy. Now $50 off.",
    cta: { label: "See the specs", href: "/products/arcwave-quiet-700-anc-headphones" },
    secondaryCta: { label: "All headphones", href: "/collections/headphones" },
    // CC0 Blender render from voltaic-assets (seed/import_assets.py writes hero-image.json with the manifest alt text).
    image: heroImage,
  },
  {
    type: "usp",
    items: [
      { icon: "truck", title: "Ships in 24 hours", text: "Standard 3–5 days or Express 2 days." },
      { icon: "shield", title: "2-year warranty", text: "Terms on every product page, before you buy." },
      { icon: "return", title: "30-day returns", text: "Changed your mind? Send it back." },
      { icon: "leaf", title: "Charger in the box?", text: "We tell you, plus the wattage and USB PD support." },
    ],
  },
  {
    type: "category-tiles",
    title: "Shop by category",
    layout: "grid",
    categories: ["headphones", "speakers", "chargers-cables", "hubs-docks", "monitors", "webcams-mics"],
  },
  {
    type: "product-carousel",
    eyebrow: "Audio",
    title: "Headphones and earbuds",
    source: { category: "headphones", sort: "featured" },
    limit: 8,
    cardVariant: "classic",
    viewAll: { label: "All headphones", href: "/collections/headphones" },
  },
  {
    type: "promo-banner",
    tone: "dark",
    title: "The one-cable desk",
    text: "A USB-C monitor, a dock and a 100 W charger: display, data and power over a single cable.",
    cta: { label: "Hubs & docks", href: "/collections/hubs-docks" },
  },
  {
    type: "product-carousel",
    eyebrow: "Power",
    title: "Chargers, cables and power banks",
    source: { category: "chargers-cables", sort: "featured" },
    limit: 8,
    cardVariant: "compact",
    viewAll: { label: "All chargers & cables", href: "/collections/chargers-cables" },
  },
];
