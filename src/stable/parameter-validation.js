import { AsyncLocalStorage } from "node:async_hooks";
import { IGNORED_CODE_POINTS, unsupportedCharacter } from "../fonts/font-registry.js";
import { drawableText } from "../text/drawable-text.js";
import { percentageValue } from "../text/amount-format.js";
import { resolveIcon } from "../icons/icon-sets.js";
import { generatedIconId } from "../icons/icon-correction.js";

// Shared checks for stable design validators; failures are TypeErrors that generation turns into repair feedback.
export function requiredText(value, field, { max, min = 1 }) {
  if (typeof value !== "string") throw new TypeError(`${field} must be a string`);
  const trimmedLength = value.trim().length;
  if (trimmedLength < min) throw new TypeError(`${field} must contain at least ${min} character${min === 1 ? "" : "s"} after trimming whitespace; received ${trimmedLength}`);
  if (value.length > max) throw new TypeError(`${field} has ${value.length} characters including whitespace; maximum is ${max}`);
  // A character the fonts cannot draw would fail at render time; rejecting it here lets generation repair it.
  assertDrawableText(value, field);
  return value.trim();
}

export function assertDrawableText(value, field) {
  const text = drawableText(value);
  if (text.trim() && [...text].every(character => !character.trim() || IGNORED_CODE_POINTS.includes(character.codePointAt(0)))) {
    throw new TypeError(field + " must contain visible text");
  }
  const unsupported = unsupportedCharacter(text);
  if (unsupported) {
    const codePoint = unsupported.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    throw new TypeError(`${field} contains "${unsupported}" (U+${codePoint}), which the fonts cannot draw consistently across all bundled families and weights. Use supported Latin-script, Chinese (Simplified or Traditional), Japanese or Korean text. Use icons for symbols`);
  }
}

export function requiredExactText(value, field, limits) {
  const text = requiredText(value, field, limits);
  if (text !== value) throw new TypeError(`${field} must preserve its exact value without leading or trailing whitespace`);
  return text;
}

// An icon id that resolves in a registered set; the failure keeps the resolver's suggestions for the repair.
// Diagrams sit on light grounds, so a logo named without its variant (mongodb) resolves to its -light variant when only
// variants exist. The returned id is the one that resolves, so validation stays idempotent.
export function requiredIcon(value, field) {
  const icon = generatedIconId(requiredText(value, field, { max: 64 }));
  const candidates = icon.startsWith("thesvg") && !/-(?:light|dark)$/.test(icon) ? [icon, `${icon}-light`] : [icon];
  let failure;
  for (const candidate of candidates) {
    try {
      resolveIcon(candidate);
      return candidate;
    } catch (error) {
      failure ??= error;
    }
  }
  throw Object.assign(new TypeError(`${field}: ${failure.message}. Use a Tabler icon such as tabler:bolt, or a logo such as thesvg-color:postgresql`), { technicalIssueKind: failure.technicalIssueKind });
}

export function optionalText(value, field, { max }) {
  return value === undefined ? undefined : requiredText(value, field, { max });
}

// A unit, prefix or suffix is legitimately absent, and models send "" for one they have no value for; treat it as absent.
export function optionalUnit(value, field, { max }) {
  if (typeof value === "string" && !value.trim()) return undefined;
  return optionalText(value, field, { max });
}

// Models often send an empty or null title rather than omitting it; treat those as absent.
export function optionalPresentationText(value, field, { max }) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new TypeError(`${field} must be a string when provided`);
  return value.trim() ? requiredText(value, field, { max }) : undefined;
}

export function requireObject(value, field) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`${field} must be an object`);
  return value;
}

export function requireKnownFields(value, field, properties) {
  requireObject(value, field);
  const unknown = Object.keys(value).filter((key) => !Object.hasOwn(properties, key));
  if (unknown.length) throw new TypeError(`${field} contains unsupported fields: ${unknown.join(", ")}`);
  return value;
}

// An array of min to max items; noun names the items in the message ("steps must list 2–6 steps").
export function requireList(value, field, { min = 0, max, noun }) {
  if (Array.isArray(value) && value.length >= min && value.length <= max) {
    for (let index = 0; index < value.length; index++) {
      if (!Object.hasOwn(value, index)) throw new TypeError(`${field}[${index}] must be present`);
    }
    return value;
  }
  if (min === max) throw new TypeError(`${field} must contain exactly ${min} ${noun}`);
  throw new TypeError(min ? `${field} must list ${min}–${max} ${noun}` : `${field} must list at most ${max} ${noun}`);
}

// Optional per-item fields that must be given for every item or for none, because a mix would look broken.
export function requireAllOrNone(items, key, message) {
  const given = items.filter((item) => item[key] !== undefined).length;
  if (given && given !== items.length) throw new TypeError(message);
}

// Every stable design's response starts with these: the optional title and subtext.
export const STABLE_RESPONSE_PROPERTIES = Object.freeze({
  title: Object.freeze({ type: Object.freeze(["string", "null"]), maxLength: 80 }),
  subtext: Object.freeze({ type: Object.freeze(["string", "null"]), maxLength: 120 }),
});

// The validated title and subtext, ready to spread into a design's validated parameters.
export function presentationText(value) {
  const title = optionalPresentationText(value.title, "title", { max: STABLE_RESPONSE_PROPERTIES.title.maxLength });
  const subtext = optionalPresentationText(value.subtext, "subtext", { max: STABLE_RESPONSE_PROPERTIES.subtext.maxLength });
  return { ...(title !== undefined && { title }), ...(subtext !== undefined && { subtext }) };
}

// One of a fixed set of choices, such as a tone or a kind.
export function requireChoice(value, field, choices) {
  if (!choices.includes(value)) throw new TypeError(`${field} must be one of ${choices.join(", ")}`);
  return value;
}

// The zero-based position of a row or column in a list of count items.
export function requireIndex(value, field, count) {
  if (!Number.isInteger(value) || value < 0 || value >= count) throw new TypeError(`${field} must be a whole number from 0 to ${count - 1}`);
  return value;
}

// Validators call shared helpers several levels deep. A nested untagged diagram must have its
// own default, and layouts that repeat validation must use the same language as the validator.
const labelLanguage = new AsyncLocalStorage();

export function withLabelLanguage(language, callback) {
  return labelLanguage.run(language ?? "en", callback);
}

export function validateStableParameters(definition, parameters, language) {
  return withLabelLanguage(language, () => definition.validate(parameters, { language }));
}

// Compose before case conversion (I + combining dot is İ). Only the comparison key changes.
export function labelComparisonKey(value) {
  return value.normalize("NFC").toLocaleLowerCase(labelLanguage.getStore() ?? "en");
}

function requireDistinct(values, field, keyOf) {
  const seen = new Set();
  for (const value of values) {
    const key = keyOf(value);
    if (seen.has(key)) throw new TypeError(`${field} must be different from each other; "${value}" repeats`);
    seen.add(key);
  }
}

export function requireDistinctText(values, field) {
  requireDistinct(values, field, labelComparisonKey);
}

// Only for existing contracts with case-insensitive ids or codes. Keep their original comparison.
export function requireDistinctIdentifiers(values, field) {
  requireDistinct(values, field, value => value.toLowerCase());
}

// An optional percentage label such as 32% or 7.5%, for conversion rates and shares.
export function optionalPercentage(value, field) {
  const text = optionalPresentationText(value, field, { max: 6 });
  if (text !== undefined && percentageValue(text, 2) === null) throw new TypeError(`${field} must be a percentage such as 32% or 7.5%`);
  return text;
}

// Models sometimes turn a year into a machine timestamp such as 2014-01-01T00:00:00Z; the repair asks for the readable form.
const TIMESTAMP = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

// An optional date or period label as people write it (2014, Q3 2026, Mar 12), never a timestamp.
export function optionalTimeLabel(value, field, { max }) {
  const label = optionalPresentationText(value, field, { max });
  if (label !== undefined && TIMESTAMP.test(label)) throw new TypeError(`${field} must be a readable time label such as 2014, Q3 2026, or Mar 12, not a timestamp`);
  return label;
}

// Period columns (quarters, months, years) in order: min–max short labels, none repeated.
export function validPeriods(value, { min, max, maxLength }) {
  requireList(value, "periods", { min, max, noun: "periods" });
  const periods = value.map((period, index) => requiredExactText(period, `periods[${index}]`, { max: maxLength }));
  if (new Set(periods).size !== periods.length) throw new TypeError("periods must not repeat a label");
  return periods;
}

// The first and last period index an item ({ start, end }, both named as in periods) covers; -1 for a name not in periods.
export function periodSpan(periods, { start, end }) {
  return { first: periods.indexOf(start), last: periods.indexOf(end) };
}

// Checks that an item's start and end are periods and that it does not end before it starts.
export function requirePeriodSpan(periods, item, field) {
  const { first, last } = periodSpan(periods, item);
  const known = `one of the periods (${periods.join(", ")})`;
  if (first < 0) throw new TypeError(`${field}.start must be ${known}`);
  if (last < 0) throw new TypeError(`${field}.end must be ${known}`);
  if (last < first) throw new TypeError(`${field}.end must not come before its start`);
}

// Trees arrive as a flat node list in which every node but the root names its parent by id, because Gemini rejects
// deeply nested schemas; render rebuilds the tree.
const NODE_ID_MAX = 24;

export const NODE_ID_PROPERTIES = Object.freeze({
  id: Object.freeze({ type: "string", minLength: 1, maxLength: NODE_ID_MAX }),
  parent: Object.freeze({ type: "string", minLength: 1, maxLength: NODE_ID_MAX }),
});

function depthOf(node, byId) {
  const seen = new Set([node.id]);
  let depth = 0;
  for (let current = node; current.parent !== undefined; current = byId.get(current.parent)) {
    if (seen.has(current.parent)) throw new TypeError(`nodes: ${node.id} is its own ancestor; the parents must form a tree`);
    seen.add(current.parent);
    depth += 1;
  }
  return depth;
}

// Validates the flat list: unique ids, exactly one root, parents that exist, no cycles, at most `levels` levels, and at
// most maxChildren[depth] children under a node at each depth. validNode(node, field) returns the node's own fields. The
// result keeps the input order and shape, so it validates to itself.
export function validHierarchy(nodes, { min, max, levels, maxChildren, noun, validNode }) {
  requireList(nodes, "nodes", { min, max, noun });
  const valid = nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireObject(node, field);
    const parent = node.parent === undefined ? undefined : requiredExactText(node.parent, `${field}.parent`, { max: NODE_ID_MAX });
    return { id: requiredExactText(node.id, `${field}.id`, { max: NODE_ID_MAX }), ...(parent !== undefined && { parent }), ...validNode(node, field) };
  });
  const byId = new Map();
  for (const node of valid) {
    if (byId.has(node.id)) throw new TypeError(`nodes: the id ${node.id} is used twice; give every node its own id`);
    byId.set(node.id, node);
  }
  const roots = valid.filter((node) => node.parent === undefined);
  if (roots.length !== 1) throw new TypeError(`nodes: exactly one node must leave parent out (the root); found ${roots.length}`);
  for (const node of valid) {
    if (node.parent !== undefined && !byId.has(node.parent)) throw new TypeError(`nodes: ${node.id} names the parent ${node.parent}, which is not a node id`);
  }
  const depths = new Map(valid.map((node) => [node.id, depthOf(node, byId)]));
  for (const node of valid) {
    if (depths.get(node.id) >= levels) throw new TypeError(`nodes: ${node.id} is ${depths.get(node.id) + 1} levels deep; the tree has at most ${levels} levels`);
    const children = valid.filter((child) => child.parent === node.id).length;
    const limit = maxChildren[depths.get(node.id)];
    if (children > limit) throw new TypeError(`nodes: ${node.id} has ${children} children; a node at level ${depths.get(node.id) + 1} has at most ${limit}`);
  }
  return valid;
}
