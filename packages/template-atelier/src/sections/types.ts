import type { Category, Image, Post, ProductSummary } from "@ecomm/storefront-kit";
import type { PlaceholderShape } from "@ecomm/storefront-kit/mock";
import type { ProductCardVariant } from "../components/ProductCard.js";

/**
 * Home page composition is data (FR-011-05): presets ship home.json with HomeSectionConfig[],
 * the shell resolves it into ResolvedSection[] through the CommerceClient (resolveHome).
 */
export type HomeSectionConfig =
  | { type: "hero"; eyebrow?: string; title: string; text?: string; cta?: { label: string; href: string }; secondaryCta?: { label: string; href: string }; image: ImageRef; layout?: "split" | "full" }
  | { type: "usp"; items: { icon: "truck" | "return" | "shield" | "leaf"; title: string; text: string }[] }
  | { type: "category-tiles"; title: string; eyebrow?: string; categories: string[]; layout?: "grid" | "mosaic" }
  | { type: "product-carousel"; title: string; eyebrow?: string; source: { category?: string; ids?: string[]; sort?: "featured" | "newest" | "price-asc" }; limit?: number; cardVariant?: ProductCardVariant; viewAll?: { label: string; href: string } }
  | { type: "story"; eyebrow?: string; title: string; text: string; image: ImageRef; cta?: { label: string; href: string }; reverse?: boolean }
  | { type: "lookbook"; title: string; image: ImageRef; hotspots: { x: number; y: number; productId: string }[] }
  | { type: "promo-banner"; title: string; text?: string; cta?: { label: string; href: string }; tone?: "accent" | "dark" | "surface" }
  | { type: "testimonials"; title: string; items: { quote: string; author: string; place?: string }[] }
  | { type: "blog-posts"; title: string; limit?: number }
  | { type: "newsletter" };

/** Images in presets are placeholders generated from a seed (no licensed photos in the factory). */
export type ImageRef =
  | { placeholder: { label: string; hue: number; shape: PlaceholderShape; width: number; height: number; vivid?: boolean } }
  | { src: string; alt: string; width: number; height: number };


export type ResolvedSection =
  | (Omit<Extract<HomeSectionConfig, { type: "hero" }>, "image"> & { image: Image })
  | Extract<HomeSectionConfig, { type: "usp" }>
  | (Extract<HomeSectionConfig, { type: "category-tiles" }> & { resolved: Category[] })
  | (Extract<HomeSectionConfig, { type: "product-carousel" }> & { products: ProductSummary[] })
  | (Omit<Extract<HomeSectionConfig, { type: "story" }>, "image"> & { image: Image })
  | (Omit<Extract<HomeSectionConfig, { type: "lookbook" }>, "image"> & { image: Image; products: ProductSummary[] })
  | Extract<HomeSectionConfig, { type: "promo-banner" }>
  | Extract<HomeSectionConfig, { type: "testimonials" }>
  | (Extract<HomeSectionConfig, { type: "blog-posts" }> & { posts: Post[] })
  | Extract<HomeSectionConfig, { type: "newsletter" }>;

