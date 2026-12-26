import { DESIGN_CATEGORIES } from "../design-categories.js";
import { diagramLanguage } from "../diagram-languages.js";
import de from "./de.js";
import es from "./es.js";
import fr from "./fr.js";
import id from "./id.js";
import it from "./it.js";
import ja from "./ja.js";
import ko from "./ko.js";
import nl from "./nl.js";
import pl from "./pl.js";
import ptBR from "./pt-BR.js";
import tr from "./tr.js";
import vi from "./vi.js";
import zhHans from "./zh-Hans.js";
import zhHant from "./zh-Hant.js";

// Each category's first phrase is its display name. All phrases are searchable in any interface language.
const vocabularies = new Map(Object.entries({
  de, es, fr, id, it, ja, ko, nl, pl, "pt-BR": ptBR, tr, vi, "zh-Hans": zhHans, "zh-Hant": zhHant,
}));
const titles = new Map(DESIGN_CATEGORIES.map(({ id, title }) => [id, title]));

export function localizedCategoryName(id, locale = "en") {
  const fallback = titles.get(id) ?? id;
  try {
    return vocabularies.get(diagramLanguage(locale))?.categories[id]?.[0] ?? fallback;
  } catch (error) {
    if (error instanceof RangeError) return fallback;
    throw error;
  }
}

// Keep voiced kana intact. Only Latin letters lose accents for search.
export function foldSearchText(text) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/(?:\p{Script=Latin}\p{M}*)+/gu, (word) => word.normalize("NFD").replace(/\p{M}/gu, "")
      .replaceAll("ß", "ss").replaceAll("đ", "d").replaceAll("ı", "i").replaceAll("ł", "l"))
    .replace(/(\d)×(?=\d)/g, "$1x")
    .replace(/[^\p{L}\p{N}ー]+/gu, " ").trim();
}

const phrases = new Map();
for (const { categories, terms } of vocabularies.values()) {
  for (const [id, names] of Object.entries(categories)) {
    for (const name of names) {
      const key = foldSearchText(name);
      if (key.replaceAll(" ", "") !== id.replaceAll("-", "")) phrases.set(key, { category: id });
    }
  }
  for (const [term, names] of Object.entries(terms)) {
    for (const name of names) phrases.set(foldSearchText(name), { term });
  }
}

// Longest first so 组织架构图 (org chart) and 网络架构图 (architecture) resolve independently.
// Latin phrases end at word boundaries. CJK compounds may adjoin other words or acronyms.
// The Korean noun 표 (table) on its own should not match unrelated words such as 발표 (presentation).
const pattern = [...phrases.keys()].sort((a, b) => b.length - a.length)
  .map((key) => key === "표" ? "(?<!\\p{Script=Hangul})표(?!\\p{Script=Hangul})" : (/^[a-z0-9]/.test(key) ? "\\b" : "") + key + (/[a-z0-9]$/.test(key) ? "\\b" : "")).join("|");
const matcher = new RegExp(pattern, "gu");
const connectors = /\b(?:a|con|com|da|das|de|del|der|des|do|dos|du|e|el|en|et|la|las|le|les|los|para|pour|und|un|une|y|diagramas?|diagrammes?|diagramm|vorlagen?|plantillas?|modeles?|di|dei|degli|delle|il|lo|della|per|diagrammi?|sjablonen|sjabloon|voor|van|het|dan|untuk|contoh|ve|icin|sablon|ornek|dla|szablon|wzor|mau|va|cho)\b/g;

export function searchTerms(query) {
  const normalized = foldSearchText(query);
  const categories = new Set();
  let localized = false;
  const text = normalized.replace(matcher, (name) => {
    localized = true;
    const { category, term } = phrases.get(name);
    if (category) categories.add(category);
    return term ? ` ${term} ` : " ";
  });
  return { categories, normalized, text: localized ? text.replace(connectors, " ") : query.normalize("NFKC") };
}
