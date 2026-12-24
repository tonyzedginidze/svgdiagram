import { diagramLanguage } from "./diagram-languages.js";
import { designTitles, exampleTitles, fieldTitles } from "./localized-titles.js";

// Fetch usage guidance and field names only for views that need the full template records.
export async function catalogText(language) {
  const locale = diagramLanguage(language);
  if (!locale || locale === "en") return null;
  const [titles, examples, fields, { default: details }] = await Promise.all([
    designTitles(locale),
    exampleTitles(locale),
    fieldTitles(locale),
    import(`./descriptions/${locale}.js`),
  ]);
  return { titles, examples, fields, ...details };
}

// Rank using the original fields and the translated title. Change the display text only in results.
export function designSummary({ id, title, description, usageNote, categories }, copy) {
  const text = copy?.templates[id];
  if (copy?.titles[id] && !text) throw new Error(`Missing translated description for ${id}`);
  return {
    id,
    title: copy?.titles[id] ?? title,
    description: text?.description ?? description,
    usageNote: text?.usageNote ?? usageNote,
    categories,
  };
}

// Option keys, defaults and valid input values are the same in every language.
export function designWithOptions(design, copy, options) {
  const summary = designSummary(design, copy);
  if (!copy) return { ...summary, options };
  function label(key) {
    if (!Object.hasOwn(copy.fields, key)) throw new Error(`Missing option label for ${design.id}: ${key}`);
    return copy.fields[key];
  }
  const localized = {};
  for (const [key, spec] of Object.entries(options)) {
    const option = { ...spec, label: label(spec.label) };
    // The same enum literal can mean a line style, a fill or a marker.
    if (spec.choices) option.choiceLabels = Object.fromEntries(spec.choices.map(value => [
      value, copy.fields[`${key}.${value}`] ?? label(value)
    ]));
    localized[key] = option;
  }
  return { ...summary, options: localized };
}
