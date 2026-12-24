import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireIndex, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { RingTerracesBody, layoutRingTerraces } from "./matrix-isometric-ring-terraces-sector-wedges-labeled-blocks.jsx";

export const id = "matrix-isometric-ring-terraces-sector-wedges-labeled-blocks";

const LIMITS = Object.freeze({
  ring: 16, group: 24, label: 24, perCell: 3,
  rings: Object.freeze({ min: 2, max: 3 }), groups: Object.freeze({ min: 2, max: 4 }), entries: Object.freeze({ min: 3, max: 12 }),
});

export const systemInstruction = `Show a categorical ring matrix as stepped isometric terraces: two or three concentric rings rise toward the center, the innermost highest, each split into the same two to four sector wedges by a second category, and every entry stands as one equal small block in the ring and sector it belongs to, labeled beside it. It suits innovation ambition matrices (core, adjacent and transformational by business line), technology radars by adoption ring and quadrant, stakeholder proximity by group, partner ecosystem tiers by category, and now, next and later plans by team.
Give rings as two or three distinct names of 1–${LIMITS.ring} characters, ordered from the innermost (closest, core or soonest) outward. Give groups as two to four distinct sector names of 1–${LIMITS.group} characters, listed clockwise from the upper left of the drawing. Give entries as ${LIMITS.entries.min}–${LIMITS.entries.max} records, each with label (1–${LIMITS.label} characters, distinct; a long name in its common short form), group (the exact name of one supplied group) and ring (the zero-based index of its supplied ring); at most ${LIMITS.perCell} entries share one ring and group, and their order is the order they stand in, clockwise. A ring or group may hold no entries. Never invent placements the request does not support; use your own knowledge only to name entries the request describes. Ring widths, heights and sector sizes are schematic: placement is categorical and carries no amount or rank within a cell. ${presentationInstruction("that names the matrix")}`;

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  group: { type: "string", minLength: 1, maxLength: LIMITS.group },
  ring: { type: "integer", minimum: 0, maximum: LIMITS.rings.max - 1 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rings: { type: "array", minItems: LIMITS.rings.min, maxItems: LIMITS.rings.max, items: { type: "string", minLength: 1, maxLength: LIMITS.ring } },
    groups: { type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, items: { type: "string", minLength: 1, maxLength: LIMITS.group } },
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "group", "ring"] },
    },
  },
  required: ["rings", "groups", "entries"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validEntry(entry, index, { groups, rings }) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  requireKnownFields(entry, field, entryProperties);
  const group = requiredExactText(entry.group, `${field}.group`, { max: LIMITS.group });
  if (!groups.includes(group)) throw new TypeError(`${field}.group must be one of the supplied groups: ${groups.join(", ")}`);
  return {
    label: requiredText(entry.label, `${field}.label`, { max: LIMITS.label }),
    group,
    ring: requireIndex(entry.ring, `${field}.ring`, rings.length),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.rings, "rings", { ...LIMITS.rings, noun: "rings" });
  const rings = value.rings.map((ring, index) => requiredText(ring, `rings[${index}]`, { max: LIMITS.ring }));
  requireDistinctText(rings, "rings");
  requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" });
  const groups = value.groups.map((group, index) => requiredExactText(group, `groups[${index}]`, { max: LIMITS.group }));
  requireDistinctText(groups, "groups");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const entries = value.entries.map((entry, index) => validEntry(entry, index, { groups, rings }));
  requireDistinctText(entries.map((entry) => entry.label), "entries[].label");
  for (const group of groups) {
    for (const [ring, name] of rings.entries()) {
      const count = entries.filter((entry) => entry.group === group && entry.ring === ring).length;
      if (count > LIMITS.perCell) throw new TypeError(`At most ${LIMITS.perCell} entries can share a ring and group; ${group} has ${count} in ${name}`);
    }
  }
  return { ...presentationText(value), rings, groups, entries };
}

export function render({ title, subtext, ...matrix }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRingTerraces(matrix, measureText, options, localize);
  return { body: React.createElement(RingTerracesBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
