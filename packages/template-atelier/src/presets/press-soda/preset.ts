import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };

const pl = urlsFor("pl-PL");

export const pressSoda: PresetDefinition = {
  id: "press-soda",
  template: "atelier",
  family: "press",
  label: "Press Soda — lemoniady rzemieślnicze i syropy (bez alkoholu)",
  industries: ["craft-soda", "lemonade", "syrups", "non-alcoholic-beverages", "mocktails"],
  headerVariant: "logo-left",
  productCardVariant: "classic",
  listingCardVariant: "classic",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Zestawy", href: pl.category("zestawy") },
    { label: "Kaucja", href: pl.page(pl.pages.shippingReturns) },
  ],
  productUsps: [
    { icon: "return", text: "Butelki w systemie kaucyjnym — 0,50 zł" },
    { icon: "leaf", text: "Mniej cukru niż w klasycznych napojach" },
    { icon: "truck", text: "Paczkomat do 6 butelek, kurier do 24" },
  ],
  messages: {
    "product.specs": "Szczegóły",
    "product.shippingBody": "Do 6 butelek wysyłamy paczkomatem, większe zamówienia kurierem. Kaucję 0,50 zł za butelkę odzyskasz w każdym sklepie w systemie kaucyjnym.",
    "newsletter.body": "Nowe smaki, przepisy na mocktaile i edycje sezonowe.",
  },
  referenceDemos: ["wokiee:craft-beer (layout only)", "woodmart:drinks"],
};
