import fs from "node:fs";
import path from "node:path";

const locales = ["fr", "ar", "en"];
const messagesDir = path.join(process.cwd(), "src/i18n/messages");

function readDictionary(locale) {
  const filePath = path.join(messagesDir, `${locale}.json`);
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function collectShape(value, prefix = "") {
  return Object.entries(value).flatMap(([key, nested]) => {
    const current = prefix ? `${prefix}.${key}` : key;
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      return collectShape(nested, current);
    }
    return [`${current}:${Array.isArray(nested) ? "array" : typeof nested}`];
  }).sort();
}

const dictionaries = Object.fromEntries(locales.map((locale) => [locale, readDictionary(locale)]));
const referenceShape = collectShape(dictionaries.fr);
let failed = false;

for (const locale of locales) {
  const dictionary = dictionaries[locale];
  const shape = collectShape(dictionary);
  const missing = referenceShape.filter((key) => !shape.includes(key));
  const extra = shape.filter((key) => !referenceShape.includes(key));
  const empty = [];

  function inspect(value, prefix = "") {
    for (const [key, nested] of Object.entries(value)) {
      const current = prefix ? `${prefix}.${key}` : key;
      if (nested && typeof nested === "object" && !Array.isArray(nested)) {
        inspect(nested, current);
      } else if (typeof nested !== "string" || nested.trim().length === 0) {
        empty.push(current);
      }
    }
  }

  inspect(dictionary);
  if (missing.length || extra.length || empty.length) {
    failed = true;
    console.error(`[i18n] ${locale}: incohérence détectée`);
    if (missing.length) console.error("  Clés absentes:", missing.join(", "));
    if (extra.length) console.error("  Clés supplémentaires:", extra.join(", "));
    if (empty.length) console.error("  Valeurs vides/non textuelles:", empty.join(", "));
  } else {
    console.log(`[i18n] ${locale}: dictionnaire complet (${shape.length} entrées)`);
  }
}

if (failed) process.exit(1);
console.log("[i18n] Les trois dictionnaires sont cohérents.");
