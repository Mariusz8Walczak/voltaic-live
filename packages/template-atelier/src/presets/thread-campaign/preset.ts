import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };

const pl = urlsFor("pl-PL");

export const threadCampaign: PresetDefinition = {
  id: "thread-campaign",
  template: "atelier",
  family: "thread",
  label: "Thread Campaign — moda, odzież i obuwie",
  industries: ["fashion", "apparel", "footwear", "accessories", "streetwear", "sustainable-fashion"],
  headerVariant: "category-bar",
  productCardVariant: "editorial",
  listingCardVariant: "editorial",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Nowości", href: `${pl.search()}?sort=newest` },
    { label: "Tabela rozmiarów", href: pl.page("tabela-rozmiarow") },
  ],
  productUsps: [
    { icon: "truck", text: "Darmowa dostawa od 300 zł" },
    { icon: "return", text: "30 dni na zwrot, darmowa wymiana rozmiaru" },
    { icon: "leaf", text: "Materiały z certyfikatem GOTS i z recyklingu" },
  ],
  messages: {
    "product.specs": "Skład i pielęgnacja",
    "product.shippingBody": "Wysyłamy w 24 godziny paczkomatem lub kurierem. Masz 30 dni na zwrot, a wymiana rozmiaru jest bezpłatna.",
    "newsletter.body": "Nowe kolekcje i przedsprzedaże dzień wcześniej niż dla wszystkich. Bez spamu.",
  },
  referenceDemos: ["woodmart:fashion", "woodmart:fashion-color", "wokiee:fashion (layout)", "wokiee:lookbook"],
};
