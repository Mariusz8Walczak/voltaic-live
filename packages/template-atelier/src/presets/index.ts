import { circuitSpec } from "./circuit-spec/preset.js";
import { harvestFresh } from "./harvest-fresh/preset.js";
import { hearthClassic } from "./hearth-classic/preset.js";
import { lumenEditorial } from "./lumen-editorial/preset.js";
import { pressJuice } from "./press-juice/preset.js";
import { pressSoda } from "./press-soda/preset.js";
import { remedyHerbal } from "./remedy-herbal/preset.js";
import { threadCampaign } from "./thread-campaign/preset.js";
import { languageOf } from "../i18n/index.js";
import type { PresetCopy, PresetDefinition } from "./types.js";

export type { PresetCopy, PresetDefinition };

/** Sorted by id (deterministic iteration for registry export). */
export const presets: Record<string, PresetDefinition> = {
  [circuitSpec.id]: circuitSpec,
  [harvestFresh.id]: harvestFresh,
  [hearthClassic.id]: hearthClassic,
  [lumenEditorial.id]: lumenEditorial,
  [pressJuice.id]: pressJuice,
  [pressSoda.id]: pressSoda,
  [remedyHerbal.id]: remedyHerbal,
  [threadCampaign.id]: threadCampaign,
};

/**
 * Preset by id. With a locale, shopper-facing copy (messages, productUsps, headerLinks, home) is taken for that language:
 * Polish (or no locale) returns the preset as authored; another language uses `localized[lang]`, or no copy at all.
 */
export function getPreset(id: string, locale?: string): PresetDefinition {
  const p = presets[id];
  if (!p) throw new Error(`Unknown preset "${id}". Known: ${Object.keys(presets).join(", ")}`);
  const lang = locale === undefined ? "pl" : languageOf(locale);
  if (lang === "pl") return p;
  const copy: PresetCopy = p.localized?.[lang] ?? { messages: {}, productUsps: [], headerLinks: [] };
  return { ...p, home: copy.home ?? p.home, messages: copy.messages, productUsps: copy.productUsps, headerLinks: copy.headerLinks };
}
