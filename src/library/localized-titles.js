import { diagramLanguage } from "./diagram-languages.js";

// Load a single language on demand. Never change the shared English catalog or the IDs used in links.
export async function designTitles(language) {
  const locale = diagramLanguage(language);
  if (!locale || locale === "en") return null;
  return (await import(`./titles/${locale}.js`)).default;
}

export function withLocalizedTitles(designs, titles) {
  if (!titles) return designs;
  return designs.map((design) => titles[design.id] ? { ...design, localizedTitle: titles[design.id] } : design);
}
