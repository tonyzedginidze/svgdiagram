import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { LIBRARY_DIRECTORY } from "./design-library.js";
import { resolveDiagramLanguage } from "./diagram-languages.js";
import titles from "./titles/zh-Hans.js";

// All locales cover the same published IDs. The title index is small and needs no directory scan.
export const LOCALIZED_DESIGNS = Object.freeze(Object.keys(titles));
const published = new Set(LOCALIZED_DESIGNS);
const dictionaries = new Map();
const fixtures = new Map();

export function localizedExample(designId, requestedLanguage) {
  const language = resolveDiagramLanguage(requestedLanguage);
  if (!published.has(designId) || !language || language === "en") return null;
  if (!dictionaries.has(language)) {
    const file = new URL(`./examples/${language}.json`, import.meta.url);
    dictionaries.set(language, JSON.parse(readFileSync(file, "utf8")));
  }
  const translations = dictionaries.get(language)[designId];
  if (!translations) throw new Error(`Missing ${language} example for ${designId}`);
  if (!fixtures.has(designId)) {
    fixtures.set(designId, readFileSync(resolve(LIBRARY_DIRECTORY, designId, "fixtures/canonical.json"), "utf8"));
  }

  // Parse a fresh copy. A phrase is scoped to one fixture, so visible names and their references
  // stay in sync. Never run this substitution on submitted parameters, saved edits or rendered SVG.
  const example = JSON.parse(fixtures.get(designId), (_, value) =>
    typeof value === "string" && Object.hasOwn(translations, value) ? translations[value] : value);
  return example.parameters ?? example;
}
