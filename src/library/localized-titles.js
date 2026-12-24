import { diagramLanguage } from "./diagram-languages.js";

// Load a single language on demand. Never change the shared English catalog or the IDs used in links.
export async function designTitles(language) {
  const locale = diagramLanguage(language);
  if (!locale || locale === "en") return null;
  return (await import(`./titles/${locale}.js`)).default;
}

export async function exampleTitles(language) {
  const locale = diagramLanguage(language);
  if (!locale || locale === "en") return null;
  return (await import(`./example-titles/${locale}.js`)).default;
}

export async function fieldTitles(language) {
  const locale = diagramLanguage(language);
  if (!locale || locale === "en") return null;
  return (await import(`./fields/${locale}.js`)).default;
}

export function withLocalizedTitles(designs, titles, examples) {
  if (!titles) return designs;
  return designs.map((design) => titles[design.id] ? { ...design, localizedTitle: titles[design.id], exampleTitle: examples?.[design.id] } : design);
}
