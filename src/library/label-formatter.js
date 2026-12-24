import { decimalText, percentSign } from "../text/amount-format.js";

export function createLabelFormatter(locale, designId, dictionary) {
  const overrides = dictionary?.designs[designId];

  function localize(key, values) {
    const text = dictionary ? overrides?.[key] ?? dictionary.labels[key] : key;
    if (typeof text !== "string") throw new Error(`Missing ${locale} label in ${designId}: ${key}`);
    if (!text.includes("{")) return text;
    return text.replace(/\{(\w+)\}/g, (_, field) => {
      if (values?.[field] === undefined) throw new Error(`Missing label value {${field}} in ${designId}: ${key}`);
      return values[field];
    });
  }
  // An unspecified locale preserves the original template's date format.
  if (locale) localize.language = locale;
  localize.percent = percentSign(locale);
  localize.decimal = value => decimalText(value, locale);
  return localize;
}

// Public layout helpers can be called directly, outside the async renderer.
export const englishLabels = Object.freeze(createLabelFormatter());
