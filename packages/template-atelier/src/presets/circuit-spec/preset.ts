import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };
import homeEn from "./home.en.json" with { type: "json" };

const pl = urlsFor("pl-PL");
const en = urlsFor("en-US");

export const circuitSpec: PresetDefinition = {
  id: "circuit-spec",
  template: "atelier",
  family: "circuit",
  label: "Circuit Spec — elektronika, AGD, sprzęt z parametrami",
  industries: ["electronics", "consumer-electronics", "computers", "phones", "audio", "home-appliances"],
  headerVariant: "category-bar",
  productCardVariant: "classic",
  listingCardVariant: "classic",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Promocje", href: `${pl.search()}?sort=price-asc` },
    { label: "Serwis i gwarancja", href: pl.page(pl.pages.shippingReturns) },
  ],
  productUsps: [
    { icon: "truck", text: "Wysyłka w 24 h, darmowa od 99 zł" },
    { icon: "shield", text: "Gwarancja producenta 24 miesiące" },
    { icon: "return", text: "30 dni na zwrot, odbiór zużytego sprzętu gratis" },
  ],
  messages: {
    "product.specs": "Specyfikacja",
    "product.shippingBody": "Zamówienia złożone do 14:00 wysyłamy tego samego dnia. Przy dostawie nowego urządzenia bezpłatnie odbierzemy zużyty sprzęt tego samego rodzaju.",
    "newsletter.body": "Promocje tygodnia i testy sprzętu. Raz w tygodniu, bez spamu.",
  },
  localized: {
    en: {
      home: homeEn as HomeSectionConfig[],
      messages: {
        "product.specs": "Specifications",
        "product.shippingBody": "Orders placed by 2 p.m. ship the same business day. Changed your mind? Return it within 30 days.",
        "newsletter.body": "This week's deals and gear reviews. Once a week, no spam.",
      },
      productUsps: [
        { icon: "truck", text: "Ships within 24 hours" },
        { icon: "shield", text: "24-month manufacturer warranty" },
        { icon: "return", text: "30-day returns" },
      ],
      headerLinks: [
        { label: "Deals", href: `${en.search()}?sort=price-asc` },
        { label: "Warranty & service", href: en.page(en.pages.shippingReturns) },
      ],
    },
  },
  referenceDemos: ["woodmart:electronics", "woodmart:mega-electronics", "wokiee:electronics", "wokiee:hardware"],
};
