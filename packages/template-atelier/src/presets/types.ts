import type { ProductUsp } from "../context/StorefrontContext.js";
import type { HeaderVariant } from "../components/Header.js";
import type { ProductCardVariant } from "../components/ProductCard.js";
import type { Messages } from "../i18n/index.js";
import type { HomeSectionConfig } from "../sections/types.js";

/** Shopper-facing preset copy that depends on the shop language. */
export interface PresetCopy {
  messages: Partial<Messages>;
  productUsps: ProductUsp[];
  headerLinks: { label: string; href: string }[];
  /** Home composition in this language (copy, links in this language's paths, this language's mock catalogue ids/slugs). */
  home?: HomeSectionConfig[];
}

/** A preset = default tokens (tokens.css) + home composition + component variants + industry copy. No component forks. */
export interface PresetDefinition {
  id: string;
  template: "atelier";
  family: string;
  label: string;
  /** Industries this preset is recommended for (feeds registry/templates for the recommender). */
  industries: string[];
  headerVariant: HeaderVariant;
  productCardVariant: ProductCardVariant;
  listingCardVariant: ProductCardVariant;
  home: HomeSectionConfig[];
  headerLinks: { label: string; href: string }[];
  productUsps: ProductUsp[];
  /** Industry-specific UI copy overriding template defaults. Written in Polish (the source language). */
  messages: Partial<Messages>;
  /**
   * The same shopper-facing copy for other languages, keyed by language subtag ("en").
   * Read through getPreset(id, locale); a language without an entry gets none of the Polish copy (catalogue defaults,
   * no USPs, no header links) rather than Polish text in a foreign-language shop.
   */
  localized?: Partial<Record<string, PresetCopy>>;
  /** UX references only (ADR-006). Nothing from these demos is copied. */
  referenceDemos: string[];
}
