import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };
import homeEn from "./home.en.json" with { type: "json" };

const pl = urlsFor("pl-PL");
const en = urlsFor("en-US");

export const harvestFresh: PresetDefinition = {
  id: "harvest-fresh",
  template: "atelier",
  family: "harvest",
  label: "Harvest Fresh — żywność świeża, warzywa, piekarnie, delikatesy",
  industries: ["grocery", "fresh-produce", "farm-shop", "bakery", "delicatessen", "organic-food"],
  headerVariant: "logo-left",
  productCardVariant: "compact",
  listingCardVariant: "compact",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Skrzynki", href: pl.category("skrzynki") },
    { label: "Strefy dowozu", href: pl.page(pl.pages.shippingReturns) },
  ],
  productUsps: [
    { icon: "truck", text: "Dowóz w 2-godzinnym oknie, minimalne zamówienie 60 zł" },
    { icon: "leaf", text: "Z pola na stół w 24 godziny" },
    { icon: "shield", text: "Świeżość gwarantowana albo zwrot pieniędzy" },
  ],
  messages: {
    "product.specs": "Informacje o produkcie",
    "product.shippingBody": "Dowozimy własnym transportem w wybranym 2-godzinnym oknie lub do odbioru w sklepie przy gospodarstwie. Żywność łatwo psująca się nie podlega zwrotowi, ale jeśli coś nie było świeże — oddamy pieniądze.",
    "newsletter.body": "Co tydzień lista tego, co jest w sezonie, i przepis na niedzielny obiad.",
  },
  localized: {
    en: {
      home: homeEn as HomeSectionConfig[],
      messages: {
        "product.specs": "Product information",
        "product.shippingBody": "We deliver with our own vans in the 2-hour window you choose, or you can pick up at the farm store. Perishable food can't be returned, but if anything wasn't fresh, we'll refund you.",
        "newsletter.body": "Every week: what's in season, plus a recipe for Sunday dinner.",
      },
      productUsps: [
        { icon: "truck", text: "Delivery in a 2-hour window" },
        { icon: "leaf", text: "From field to table in 24 hours" },
        { icon: "shield", text: "Freshness guaranteed or your money back" },
      ],
      headerLinks: [
        { label: "Produce boxes", href: en.category("produce-boxes") },
        { label: "Delivery areas", href: en.page(en.pages.shippingReturns) },
      ],
    },
  },
  referenceDemos: ["woodmart:grocery", "woodmart:organic", "wokiee:organic", "wokiee:bakery"],
};
