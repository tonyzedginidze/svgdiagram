import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { PODIUM_MIN_SHARE, WinnersPodiumBody, layoutWinnersPodium } from "./comparison-winners-podium.jsx";

export const id = "comparison-winners-podium";

const LIMITS = Object.freeze({ entries: { min: 3, max: 5 }, name: 26, description: 80, unit: 14, value: 1e12 });
const MIN_PERCENT = Math.round(PODIUM_MIN_SHARE * 100);

export const systemInstruction = `Show ${LIMITS.entries.min} to ${LIMITS.entries.max} ranked entries as a winners podium of solid blocks: first place stands in the middle, second to its left, third to its right and further places outward, each block as tall as its value to scale from zero, with its rank on its front face and its value, name and description above it. Use for top sellers by revenue, regions by growth, vendors by evaluation score, teams or proposals by votes, products by adoption, or any short ranking measured in one unit.
Keep every supplied entry when the list fits the supported count. Order entries by value from first place down, retaining the source order for equal values, which share a rank. Each entry has a name of 1 to ${LIMITS.name} characters (copy the supplied name with its spelling and accents), value, the supplied positive measure it is ranked by, and a description of 1 to ${LIMITS.description} characters saying specifically what earned that place. Every value is at least ${MIN_PERCENT}% of first place's value. Give unit, up to ${LIMITS.unit} characters (such as points, votes or million USD), when the values have one. Use only supplied values; never invent scores, amounts or ranks.
${presentationInstruction("that names what is ranked")}`;

const entryProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["name", "value", "description"] } },
  },
  required: ["entries"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validEntry(entry, index) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  const value = requiredNumber(entry.value, `${path}.value`, { min: 0, max: LIMITS.value });
  if (value === 0) throw new TypeError(`${path}.value must be above 0`);
  return {
    name: requiredText(entry.name, `${path}.name`, { max: LIMITS.name }),
    value,
    description: requiredText(entry.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map(validEntry);
  requireDistinctText(entries.map((entry) => entry.name), "entry names");
  entries.forEach((entry, index) => {
    if (index && entry.value > entries[index - 1].value) throw new TypeError(`entries[${index}].value is above the place before it; give the entries from first place down`);
    if (entry.value < entries[0].value * PODIUM_MIN_SHARE) throw new TypeError(`entries[${index}].value is under ${MIN_PERCENT}% of first place's value, too short a block to hold its rank`);
  });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), entries };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWinnersPodium(parameters, measureText, options, localize);
  return { body: React.createElement(WinnersPodiumBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
