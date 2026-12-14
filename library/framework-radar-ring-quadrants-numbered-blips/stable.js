import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireIndex,
  requireKnownFields, requireList, requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { CHANGE_KINDS, KEY_KINDS, RadarBody, layoutRadar } from "./framework-radar-ring-quadrants-numbered-blips.jsx";

export const id = "framework-radar-ring-quadrants-numbered-blips";

const LIMITS = Object.freeze({
  quadrant: 24, ring: 14, label: 24, kindName: 24, perCell: 5,
  rings: Object.freeze({ min: 3, max: 4 }), entries: Object.freeze({ min: 6, max: 20 }),
});

export const systemInstruction = `Show a radar: four named quadrants split by two axes and three or four concentric rings from the center outward, with numbered entries placed in the quadrant and ring they belong to, and each quadrant's entries listed beside it by ring. It suits technology radars (Adopt, Trial, Assess, Hold), vendor or tool shortlists, initiative portfolios by readiness, market or channel bets by commitment, and skills or practices by maturity.
Give quadrants as exactly four distinct names of 1–${LIMITS.quadrant} characters, in upper-left, upper-right, lower-left, lower-right order. Give rings as three or four distinct names of 1–${LIMITS.ring} characters, ordered from the innermost (strongest commitment) outward. Give entries as ${LIMITS.entries.min}–${LIMITS.entries.max} records, each with label (1–${LIMITS.label} characters, distinct; a long name in its common short form), quadrant (the exact name of one supplied quadrant) and ring (the zero-based index of its supplied ring); at most ${LIMITS.perCell} entries share one quadrant and ring. Add kind only when the request states a change since a previous edition: new, moved-in (toward the center) or moved-out (away from it); otherwise omit it. Whenever any entry has a kind, give kinds: exactly four records, one per kind (unchanged, new, moved-in, moved-out), each with kind and name, the key caption of 1–${LIMITS.kindName} characters in the request's language (such as No change noted, New, Moved in and Moved out); give no kinds when no entry has one. Never invent placements or changes the request does not support; use your own knowledge only to name entries the request describes. Numbering, and a position within a ring, are derived by the drawing and carry no rank. ${presentationInstruction("that names the radar and its edition")}`;

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  quadrant: { type: "string", minLength: 1, maxLength: LIMITS.quadrant },
  ring: { type: "integer", minimum: 0, maximum: LIMITS.rings.max - 1 },
  kind: { type: "string", enum: CHANGE_KINDS },
};
const kindProperties = {
  kind: { type: "string", enum: KEY_KINDS },
  name: { type: "string", minLength: 1, maxLength: LIMITS.kindName },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    quadrants: { type: "array", minItems: 4, maxItems: 4, items: { type: "string", minLength: 1, maxLength: LIMITS.quadrant } },
    rings: { type: "array", minItems: LIMITS.rings.min, maxItems: LIMITS.rings.max, items: { type: "string", minLength: 1, maxLength: LIMITS.ring } },
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "quadrant", "ring"] },
    },
    kinds: {
      type: "array",
      minItems: KEY_KINDS.length,
      maxItems: KEY_KINDS.length,
      items: { type: "object", additionalProperties: false, properties: kindProperties, required: ["kind", "name"] },
    },
  },
  required: ["quadrants", "rings", "entries"],
};

const STYLE_OPTIONS = ["cardShape", "cardFill", "colors", "palette", "borderWeight", "shadow", "typography", "spacing", "finish"];
export const options = {
  ...Object.fromEntries(STYLE_OPTIONS.map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  cardFill: { ...DESIGN_STYLE_OPTIONS.cardFill, label: "List card fill" },
  colors: { ...DESIGN_STYLE_OPTIONS.colors, label: "Quadrant colors", default: "palette" },
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntry(entry, index, { quadrants, rings }) {
  const field = `entries[${index}]`;
  requireKnownFields(entry, field, entryProperties);
  const quadrant = requiredExactText(entry.quadrant, `${field}.quadrant`, { max: LIMITS.quadrant });
  if (!quadrants.includes(quadrant)) throw new TypeError(`${field}.quadrant must be one of the supplied quadrants: ${quadrants.join(", ")}`);
  return {
    label: requiredText(entry.label, `${field}.label`, { max: LIMITS.label }),
    quadrant,
    ring: requireIndex(entry.ring, `${field}.ring`, rings.length),
    ...(entry.kind !== undefined && { kind: requireChoice(entry.kind, `${field}.kind`, CHANGE_KINDS) }),
  };
}

function validKinds(value, changed) {
  if (!changed) {
    if (value !== undefined) throw new TypeError("kinds names the change key; give it only when an entry has a kind");
    return undefined;
  }
  if (value === undefined) throw new TypeError(`kinds is required when an entry has a kind: give one record for each of ${KEY_KINDS.join(", ")} with its key caption as name`);
  requireList(value, "kinds", { min: KEY_KINDS.length, max: KEY_KINDS.length, noun: "kinds, one per change kind" });
  const kinds = value.map((record, index) => {
    const field = `kinds[${index}]`;
    requireKnownFields(record, field, kindProperties);
    return { kind: requireChoice(record.kind, `${field}.kind`, KEY_KINDS), name: requiredText(record.name, `${field}.name`, { max: LIMITS.kindName }) };
  });
  const missing = KEY_KINDS.filter((kind) => !kinds.some((record) => record.kind === kind));
  if (missing.length) throw new TypeError(`kinds must name every kind once; missing ${missing.join(", ")}`);
  requireDistinctText(kinds.map((record) => record.name), "kinds[].name");
  return kinds;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.quadrants, "quadrants", { min: 4, max: 4, noun: "quadrants" });
  const quadrants = value.quadrants.map((quadrant, index) => requiredExactText(quadrant, `quadrants[${index}]`, { max: LIMITS.quadrant }));
  requireDistinctText(quadrants, "quadrants");
  requireList(value.rings, "rings", { ...LIMITS.rings, noun: "rings" });
  const rings = value.rings.map((ring, index) => requiredText(ring, `rings[${index}]`, { max: LIMITS.ring }));
  requireDistinctText(rings, "rings");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const entries = value.entries.map((entry, index) => validEntry(entry, index, { quadrants, rings }));
  requireDistinctText(entries.map((entry) => entry.label), "entries[].label");
  for (const quadrant of quadrants) {
    for (const [ring, name] of rings.entries()) {
      const count = entries.filter((entry) => entry.quadrant === quadrant && entry.ring === ring).length;
      if (count > LIMITS.perCell) throw new TypeError(`At most ${LIMITS.perCell} entries can share a quadrant and ring; ${quadrant} has ${count} in ${name}`);
    }
  }
  const kinds = validKinds(value.kinds, entries.some((entry) => entry.kind !== undefined));
  return { ...presentationText(value), quadrants, rings, entries, ...(kinds && { kinds }) };
}

export function render({ title, subtext, ...radar }, { measureText, options }) {
  const layout = layoutRadar(radar, measureText, options);
  return {
    body: React.createElement(RadarBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
