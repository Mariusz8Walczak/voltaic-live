import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };

const pl = urlsFor("pl-PL");

export const pressJuice: PresetDefinition = {
  id: "press-juice",
  template: "atelier",
  family: "press",
  label: "Press Juice — soki tłoczone i napoje bezalkoholowe",
  industries: ["juice", "cold-pressed-juice", "orchard-direct", "non-alcoholic-beverages", "smoothie-bar"],
  headerVariant: "logo-center",
  productCardVariant: "classic",
  listingCardVariant: "classic",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Abonament", href: pl.category("abonament") },
    { label: "O tłoczni", href: pl.page(pl.pages.about) },
  ],
  productUsps: [
    { icon: "leaf", text: "100% owoców, bez dodatku cukru" },
    { icon: "truck", text: "Kurier chłodniczy we wtorki i czwartki" },
    { icon: "return", text: "Butelki zwrotne — kaucja 1 zł" },
  ],
  messages: {
    "product.shippingBody": "Soki wysyłamy wyłącznie kurierem chłodniczym (wtorki i czwartki) lub do odbioru w tłoczni — paczkomaty odpadają, bo sok musi być w lodówce. Produkty łatwo psujące się nie podlegają zwrotowi; jeśli przesyłka dotrze ciepła, wymienimy ją.",
    "newsletter.body": "Raz w miesiącu: kalendarz tłoczni, nowe smaki i przepisy na mocktaile.",
    "product.specs": "Szczegóły",
    "product.leadTime": "Tłoczymy na zamówienie: wysyłka za {days} dni",
  },
  referenceDemos: ["wokiee:craft-beer (layout only)", "wokiee:wine (layout only)", "wokiee:coffee", "wokiee:tea", "woodmart:drinks"],
};
