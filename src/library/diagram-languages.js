// Language describes the example or the typography. It never rewrites submitted labels.
export const DIAGRAM_LANGUAGES = Object.freeze({
  en: "English",
  "zh-Hans": "简体中文",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  "pt-BR": "Português (Brasil)",
  ja: "日本語",
  id: "Bahasa Indonesia",
  "zh-Hant": "繁體中文",
  vi: "Tiếng Việt",
  ko: "한국어",
  it: "Italiano",
  nl: "Nederlands",
  tr: "Türkçe",
  pl: "Polski",
});

export const LANGUAGE_TAGS = Object.freeze(Object.keys(DIAGRAM_LANGUAGES));

const ALIASES = new Map([
  ["zh", "zh-Hans"], ["zh-cn", "zh-Hans"], ["zh-sg", "zh-Hans"],
  ["zh-tw", "zh-Hant"], ["zh-hk", "zh-Hant"], ["zh-mo", "zh-Hant"], ["zh-hant-tw", "zh-Hant"],
  ["ja-jp", "ja"], ["pt", "pt-BR"], ["id-id", "id"], ["vi-vn", "vi"], ["ko-kr", "ko"],
  ["it-it", "it"], ["nl-nl", "nl"], ["nl-be", "nl"], ["tr-tr", "tr"], ["pl-pl", "pl"],
]);

export function resolveDiagramLanguage(value) {
  const tag = typeof value === "string" ? value.trim().toLowerCase() : "";
  return LANGUAGE_TAGS.find((item) => item.toLowerCase() === tag)
    ?? ALIASES.get(tag);
}

export function diagramLanguage(value) {
  if (value === undefined) return undefined;
  const language = resolveDiagramLanguage(value);
  if (!language) {
    throw new RangeError("Unsupported language. Choose " + LANGUAGE_TAGS.join(", ") + ".");
  }
  return language;
}
