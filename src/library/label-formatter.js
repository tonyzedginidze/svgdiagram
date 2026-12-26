import { decimalText, percentText } from "../text/amount-format.js";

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
  localize.percent = value => percentText(value, locale);
  localize.decimal = value => decimalText(value, locale);
  // The number is already formatted. These labels separate even one-letter units
  // with a space, except when the locale supplies its own percent pattern.
  localize.withUnit = (numberText, unit) => {
    if (!unit) return String(numberText);
    if (unit === "%" && locale && locale !== "en") return localize.percent(numberText);
    return `${numberText} ${unit}`;
  };
  // Counted objects have a single editable noun. Use it as a label when a
  // singular count or several Polish plural forms would require inflection.
  localize.countedUnit = (unit, { includesOne = false } = {}) => {
    const first = locale === "pl" || (includesOne && ["de", "es", "fr", "it", "nl", "pt-BR", "ja", "ko"].includes(locale));
    const separator = locale === "fr" ? " :" : locale === "ja" ? "：" : ":";
    const text = first ? unit + separator : unit;
    const format = count => first ? `${text} ${count}` : `${count} ${text}`;
    return { first, text, format, legend: count => first ? format(count) : "= " + format(count) };
  };
  return localize;
}

// Public layout helpers can be called directly, outside the async renderer.
export const englishLabels = Object.freeze(createLabelFormatter());
