import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };
import homeEn from "./home.en.json" with { type: "json" };

const pl = urlsFor("pl-PL");
const en = urlsFor("en-US");

export const lumenEditorial: PresetDefinition = {
  id: "lumen-editorial",
  template: "atelier",
  family: "lumen",
  label: "Lumen Editorial — biżuteria, zegarki, dobra premium",
  industries: ["jewellery", "watches", "engagement-rings", "luxury-accessories", "silversmith"],
  headerVariant: "logo-center",
  productCardVariant: "classic",
  listingCardVariant: "classic",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Pierścionki zaręczynowe", href: pl.category("pierscionki") },
    { label: "Grawer", href: pl.page(pl.pages.about) },
  ],
  productUsps: [
    { icon: "shield", text: "Certyfikat próby i 24 miesiące gwarancji" },
    { icon: "truck", text: "Wysyłka ubezpieczona, pudełko prezentowe" },
    { icon: "return", text: "30 dni na zwrot (bez graweru)" },
  ],
  messages: {
    "product.specs": "Szczegóły wyrobu",
    "product.shippingBody": "Wysyłamy ubezpieczonym kurierem w pudełku prezentowym. Biżuteria z grawerem jest wykonywana na zamówienie i nie podlega zwrotowi.",
    "product.leadTime": "Wykonujemy na zamówienie: wysyłka za {days} dni roboczych",
    "newsletter.body": "Nowe kolekcje, porady o pielęgnacji i zaproszenia do pracowni.",
  },
  localized: {
    en: {
      home: homeEn as HomeSectionConfig[],
      messages: {
        "product.specs": "Piece details",
        "product.shippingBody": "We ship fully insured, in a gift box. Engraved pieces are made to order and can't be returned.",
        "product.leadTime": "Made to order: ships in {days} business days",
        "newsletter.body": "New collections, jewelry care tips and invitations to our studio.",
      },
      productUsps: [
        { icon: "shield", text: "Hallmarked, with a 24-month warranty" },
        { icon: "truck", text: "Insured shipping in a gift box" },
        { icon: "return", text: "30-day returns (non-engraved pieces)" },
      ],
      headerLinks: [
        { label: "Engagement rings", href: en.category("rings") },
        { label: "Engraving", href: en.page(en.pages.about) },
      ],
    },
  },
  referenceDemos: ["woodmart:jewellery", "wokiee:jewelry", "wokiee:watches"],
};
