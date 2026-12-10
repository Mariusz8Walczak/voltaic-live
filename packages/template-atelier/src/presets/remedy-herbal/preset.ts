import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };

const pl = urlsFor("pl-PL");

export const remedyHerbal: PresetDefinition = {
  id: "remedy-herbal",
  template: "atelier",
  family: "remedy",
  label: "Remedy Herbal — zioła i herbaty ziołowe (żywność, bez oświadczeń zdrowotnych)",
  industries: ["herbal-tea", "herbs", "tea-shop", "herbalist"],
  headerVariant: "logo-center",
  productCardVariant: "classic",
  listingCardVariant: "classic",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "Jak parzyć", href: pl.post("jak-parzyc-ziola") },
    { label: "O zielarni", href: pl.page(pl.pages.about) },
  ],
  productUsps: [
    { icon: "leaf", text: "Susz z polskich upraw, partia na etykiecie" },
    { icon: "truck", text: "Darmowa dostawa od 120 zł" },
    { icon: "return", text: "14 dni na zwrot nieotwartych opakowań" },
  ],
  messages: {
    "product.specs": "Parzenie i pochodzenie",
    "product.shippingBody": "Wysyłamy paczkomatem lub kurierem w 1–2 dni robocze. Nieotwarte opakowania możesz zwrócić w ciągu 14 dni.",
    "newsletter.body": "Sezonowe mieszanki i przepisy na napary. Raz w miesiącu.",
  },
  referenceDemos: ["woodmart:medical-marijuana (layout only, CBD out of scope)", "wokiee:tea"],
};
