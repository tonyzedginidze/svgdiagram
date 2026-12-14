import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { DESIGN_STYLE_OPTIONS, GRID_STYLE_OPTIONS, PERSON_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS } from "../stable/design-styles.js";

// docs/vocabulary.md is the one list of content field and option names designs may use; this reads its tables, so the doc
// and the check never disagree. Works both inside the monorepo and inside the standalone OSS package.
const STANDALONE_VOCABULARY = fileURLToPath(new URL("../../docs/vocabulary.md", import.meta.url));
const MONOREPO_VOCABULARY = fileURLToPath(new URL("../../../../docs/vocabulary.md", import.meta.url));
export const VOCABULARY_PATH = existsSync(STANDALONE_VOCABULARY) ? STANDALONE_VOCABULARY : MONOREPO_VOCABULARY;

const SHARED_OPTIONS = Object.freeze({ ...DESIGN_STYLE_OPTIONS, ...TIMELINE_STYLE_OPTIONS, ...GRID_STYLE_OPTIONS, ...PERSON_STYLE_OPTIONS });
const SECTIONS = { "Content fields": "fields", Options: "options" };
const WORD_ROW = /^\|\s*`([A-Za-z]+)`\s*\|\s*([^|]+?)\s*\|/;

export function readDesignVocabulary(path = VOCABULARY_PATH) {
  const vocabulary = { fields: new Map(), options: new Map() };
  let section;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (line.startsWith("## ")) section = SECTIONS[line.slice(3).trim()];
    const row = section && line.match(WORD_ROW);
    if (row) vocabulary[section].set(row[1], new Set(row[2].split(/\s+or\s+/)));
  }
  return vocabulary;
}

function schemaTypes(schema) {
  return (Array.isArray(schema.type) ? schema.type : [schema.type]).filter((type) => type && type !== "null");
}

function* contentFields(schema, path = "") {
  if (!schema || typeof schema !== "object") return;
  for (const [name, property] of Object.entries(schema.properties ?? {})) {
    const fieldPath = path ? `${path}.${name}` : name;
    yield { name, path: fieldPath, types: schemaTypes(property) };
    yield* contentFields(property, fieldPath);
  }
  if (schema.items) yield* contentFields(schema.items, `${path}[]`);
}

const sharedPart = ({ default: _default, label: _label, ...definition }) => definition;

// Every name a design uses must be listed with the type it has there, and a shared style option keeps its shared
// definition apart from its label and default.
export function designVocabularyIssues(definition, vocabulary = readDesignVocabulary()) {
  const issues = [];
  for (const { name, path, types } of contentFields(definition.responseSchema)) {
    const listed = vocabulary.fields.get(name);
    if (!listed) issues.push(`content field ${path} is not in the vocabulary`);
    else for (const type of types.filter((type) => !listed.has(type))) issues.push(`content field ${path} is ${type}; the vocabulary lists ${name} as ${[...listed].join(" or ")}`);
  }
  for (const [name, option] of Object.entries(definition.options ?? {})) {
    const listed = vocabulary.options.get(name);
    if (!listed) issues.push(`option ${name} is not in the vocabulary`);
    else if (!listed.has(option.type)) issues.push(`option ${name} is ${option.type}; the vocabulary lists it as ${[...listed].join(" or ")}`);
    if (SHARED_OPTIONS[name] && !isDeepStrictEqual(sharedPart(option), sharedPart(SHARED_OPTIONS[name]))) issues.push(`option ${name} changes the shared definition beyond its label and default`);
  }
  return issues;
}

export function assertDesignVocabulary(definition, vocabulary) {
  const issues = designVocabularyIssues(definition, vocabulary);
  if (issues.length) throw new TypeError(`Design ${definition.id} breaks docs/vocabulary.md:\n- ${issues.join("\n- ")}`);
}
