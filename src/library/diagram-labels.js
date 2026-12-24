import { createLabelFormatter, englishLabels } from "./label-formatter.js";
import { diagramLanguage } from "./diagram-languages.js";

// A renderer chooses each label before measuring it. Only template words enter the dictionary,
// never the caller's text or interpolation values. A few words have different senses across designs.
export async function diagramLabels(language, designId) {
  const locale = diagramLanguage(language);
  if (!locale || locale === "en") return englishLabels;
  const { default: dictionary } = await import(`./labels/${locale}.js`);
  return createLabelFormatter(locale, designId, dictionary);
}
