// Language describes the example or the typography. It never rewrites submitted labels.
export const DIAGRAM_LANGUAGES = Object.freeze({
  en: "English",
  "zh-Hans": "简体中文",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  "pt-BR": "Português (Brasil)",
  ja: "日本語",
});

export const LANGUAGE_TAGS = Object.freeze(Object.keys(DIAGRAM_LANGUAGES));

const ALIASES = new Map([
  ["zh", "zh-Hans"], ["zh-cn", "zh-Hans"], ["zh-sg", "zh-Hans"], ["ja-jp", "ja"], ["pt", "pt-BR"],
]);

export function diagramLanguage(value) {
  if (value === undefined) return undefined;
  const tag = typeof value === "string" ? value.trim().toLowerCase() : "";
  const language = LANGUAGE_TAGS.find((item) => item.toLowerCase() === tag)
    ?? ALIASES.get(tag);
  if (!language) {
    throw new RangeError("Unsupported language. Choose " + LANGUAGE_TAGS.join(", ") + ".");
  }
  return language;
}
