import type { PresetDefinition } from "../types.js";
import { urlsFor } from "../../routing/paths.js";
import type { HomeSectionConfig } from "../../sections/types.js";
import home from "./home.json" with { type: "json" };

const pl = urlsFor("pl-PL");

export const hearthClassic: PresetDefinition = {
  id: "hearth-classic",
  template: "atelier",
  family: "hearth",
  label: "Hearth Classic — meble i wnętrza",
  industries: ["furniture", "interior", "home-decor", "woodcraft", "lighting"],
  headerVariant: "logo-left",
  productCardVariant: "classic",
  listingCardVariant: "classic",
  home: home as HomeSectionConfig[],
  headerLinks: [
    { label: "O pracowni", href: pl.page(pl.pages.about) },
    { label: "Kontakt", href: pl.page(pl.pages.contact) },
  ],
  productUsps: [
    { icon: "truck", text: "Transport z wniesieniem" },
    { icon: "return", text: "14 dni na zwrot" },
    { icon: "shield", text: "5 lat gwarancji" },
  ],
  messages: {
    "product.shippingBody": "Meble dostarczamy własnym transportem z wniesieniem. Dodatki wysyłamy kurierem lub do paczkomatu. Masz 14 dni na zwrot (meble na wymiar nie podlegają zwrotowi).",
  },
  referenceDemos: ["woodmart:furniture", "woodmart:furniture-2", "wokiee:furniture"],
};
