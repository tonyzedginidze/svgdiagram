import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./pyramid-tier-owned-brick-mosaic.jsx";
export const id = "pyramid-tier-owned-brick-mosaic";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const identity = text(24);
export const systemInstruction =
  "Show three to five supplied ordered tiers as a flat triangular brick mosaic. Each level has internal id up to 24 characters and name up to 22 characters. The top tier owns one entry, the second two, continuing to the tier count; this is a structural layout, not a measured quantity. Supply six to fifteen flat entries each with group referencing an exact level id, label up to 24 characters and description up to 42 characters. Preserve level and within-level entry order. The geometry shows tier membership only, not inferred parent-child links between bricks, numeric importance or causal dependencies. Suitable for strategy components, support models and learning pathways. " +
  presentationInstruction("that names the tiered composition");
const levelProperties = { id: identity, name: text(22) },
  entryProperties = { group: identity, label: text(24), description: text(42) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: levelProperties,
        required: ["id", "name"],
      },
    },
    entries: {
      type: "array",
      minItems: 6,
      maxItems: 15,
      items: {
        type: "object",
        additionalProperties: false,
        properties: entryProperties,
        required: ["group", "label", "description"],
      },
    },
  },
  required: ["levels", "entries"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", {
    min: 3,
    max: 5,
    noun: "tiers",
  }).map((l, i) => {
    requireKnownFields(l, `levels[${i}]`, levelProperties);
    return {
      id: requiredExactText(l.id, `levels[${i}].id`, { max: 24 }),
      name: requiredText(l.name, `levels[${i}].name`, { max: 22 }),
    };
  });
  if (new Set(levels.map((l) => l.id)).size !== levels.length)
    throw new TypeError("Tier identities must be distinct");
  requireDistinctText(
    levels.map((l) => l.name),
    "Tier names",
  );
  const entries = requireList(value.entries, "entries", {
    min: 6,
    max: 15,
    noun: "bricks",
  }).map((e, i) => {
    requireKnownFields(e, `entries[${i}]`, entryProperties);
    const group = requiredExactText(e.group, `entries[${i}].group`, {
      max: 24,
    });
    if (!levels.some((l) => l.id === group))
      throw new TypeError("Each brick must reference an exact supplied tier");
    return {
      group,
      label: requiredText(e.label, `entries[${i}].label`, { max: 24 }),
      description: requiredText(e.description, `entries[${i}].description`, {
        max: 42,
      }),
    };
  });
  for (const [i, l] of levels.entries()) {
    const owned = entries.filter((e) => e.group === l.id);
    if (owned.length !== i + 1)
      throw new TypeError(
        "Successive tiers must own one, two, three and onward bricks",
      );
    requireDistinctText(
      owned.map((e) => e.label),
      "Tier brick labels",
    );
  }
  return { ...presentationText(value), levels, entries };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
