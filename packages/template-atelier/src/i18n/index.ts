import { en } from "./en.js";
import { pl, type MessageKey, type Messages } from "./pl.js";

export type { MessageKey, Messages };

/** Catalogues by language subtag. pl is the source catalogue and the fallback for any unknown language. */
const catalogs: Record<string, Messages> = { en, pl };

/** Language subtag of a BCP 47 locale ("en-US" -> "en"), lower-cased. */
export function languageOf(locale: string): string {
  return (locale.split("-")[0] ?? "").toLowerCase();
}

/** Message catalogue for a locale: "en-*" -> English, anything else -> Polish. */
export function messagesFor(locale: string): Messages {
  return catalogs[languageOf(locale)] ?? pl;
}

export function createTranslator(locale: string, overrides: Partial<Messages> = {}) {
  const messages = { ...messagesFor(locale), ...overrides };
  return function t(key: MessageKey, vars: Record<string, string | number> = {}): string {
    return messages[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
  };
}

export type Translate = ReturnType<typeof createTranslator>;
