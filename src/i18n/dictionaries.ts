import fr from "./messages/fr.json";
import ar from "./messages/ar.json";
import en from "./messages/en.json";
import type { Locale } from "./config";

export type Dictionary = typeof fr;

const dictionaries: Record<Locale, Dictionary> = {
  fr,
  ar,
  en,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
