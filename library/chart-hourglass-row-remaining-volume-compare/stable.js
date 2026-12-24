import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HourglassRowBody, hourglassSand, layoutHourglassRow, minimumSand } from "./chart-hourglass-row-remaining-volume-compare.jsx";

export const id = "chart-hourglass-row-remaining-volume-compare";

const LIMITS = Object.freeze({ hourglasses: { min: 2, max: 5 }, label: 22, heading: 14, description: 40, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.hourglasses.min} to ${LIMITS.hourglasses.max} finite allowances side by side as identical hourglasses: each glass holds one item's own total as sand, the sand resting in the upper bulb is what remains and the pile in the lower bulb is what has been used, each volume to scale. It suits budget burn across teams, months left on several contracts, runway across products, or quotas used by person. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give valueLabel and remainingLabel, each 1–${LIMITS.heading} characters, naming the used and the remaining state in the request's terms, such as Spent and Left. Give the hourglasses in the request's order, each with a distinct label of 1–${LIMITS.label} characters naming the item, capacity, its total as a finite number above zero, and value, the amount used, from zero up to capacity, all in one common unit; optionally a description of 1–${LIMITS.description} characters with a specific short note on that item, given for every hourglass or for none. The diagram derives each remaining amount and share, so never add them yourself. Never invent amounts: every number comes from the request. ${presentationInstruction("that names the allowances and how far they have run down")}`;

const hourglassProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  capacity: { type: "number", exclusiveMinimum: 0 },
  value: { type: "number", minimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    hourglasses: {
      type: "array",
      minItems: LIMITS.hourglasses.min,
      maxItems: LIMITS.hourglasses.max,
      items: { type: "object", additionalProperties: false, properties: hourglassProperties, required: ["label", "capacity", "value"] },
    },
  },
  required: ["valueLabel", "remainingLabel", "hourglasses"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHourglass(item, index) {
  const path = `hourglasses[${index}]`;
  requireObject(item, path);
  requireKnownFields(item, path, hourglassProperties);
  const capacity = requiredNumber(item.capacity, `${path}.capacity`);
  if (capacity <= 0) throw new TypeError(`${path}.capacity must be a finite number above zero`);
  const value = requiredNumber(item.value, `${path}.value`, { min: 0, max: capacity });
  const sand = hourglassSand(capacity, value);
  if (sand.remaining > 0 && sand.level < minimumSand) throw new TypeError(`${path}: the remaining amount is too small relative to capacity to draw visibly`);
  if (value > 0 && sand.peak < minimumSand) throw new TypeError(`${path}.value is too small relative to capacity to draw visibly`);
  const description = optionalText(item.description, `${path}.description`, { max: LIMITS.description });
  return { label: requiredText(item.label, `${path}.label`, { max: LIMITS.label }), capacity, value, ...(description === undefined ? {} : { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const hourglasses = requireList(value.hourglasses, "hourglasses", { ...LIMITS.hourglasses, noun: "hourglasses" }).map(validHourglass);
  requireDistinctText(hourglasses.map((item) => item.label), "Hourglass labels");
  requireAllOrNone(hourglasses, "description", "Give a description for every hourglass or for none");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, remainingLabel], "valueLabel and remainingLabel");
  const units = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) units[key] = text;
  }
  return { ...presentationText(value), ...units, valueLabel, remainingLabel, hourglasses };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHourglassRow(parameters, measureText, options, localize);
  return { body: React.createElement(HourglassRowBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
