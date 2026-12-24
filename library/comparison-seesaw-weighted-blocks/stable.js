import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { SeesawBody, SEESAW_LIMITS, layoutSeesaw } from "./comparison-seesaw-weighted-blocks.jsx";

export const id = "comparison-seesaw-weighted-blocks";

const LIMITS = Object.freeze({ name: 22, description: 90, unit: 12, value: SEESAW_LIMITS.value });

export const systemInstruction = `Show two sides of one decision on a seesaw: each side's whole-number count stands on its end of the plank as stacked blocks, one block per unit, and the plank tilts toward the heavier side by an angle derived from the two counts, with each side's name, count and description beneath its end. Use for votes for two proposals, open risks against mitigations, arguments for and against, headcount requests of two teams, or defects found in two releases.
Give exactly two sides, each with a name of 1 to ${LIMITS.name} characters, a description of 1 to ${LIMITS.description} characters saying specifically what weighs on that side, and value, the supplied whole-number count of that side from 0 to ${LIMITS.value}, in one shared unit. Give unit, up to ${LIMITS.unit} characters (such as votes or risks), when the counts have one. At least one value is above 0. Use only supplied counts; never invent, estimate or scale numbers.
${presentationInstruction("that names the decision")}`;

const sideProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "integer", minimum: 0, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    sides: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: sideProperties, required: ["name", "description", "value"] } },
  },
  required: ["sides"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSide(side, index) {
  const path = `sides[${index}]`;
  requireKnownFields(side, path, sideProperties);
  return {
    name: requiredText(side.name, `${path}.name`, { max: LIMITS.name }),
    description: requiredText(side.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(side.value, `${path}.value`, { min: 0, max: LIMITS.value, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sides = requireList(value.sides, "sides", { min: 2, max: 2, noun: "sides" }).map(validSide);
  requireDistinctText(sides.map((side) => side.name), "side names");
  if (sides.every((side) => side.value === 0)) throw new TypeError("At least one side needs a value above 0");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), sides };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSeesaw(parameters, measureText, options, localize);
  return { body: React.createElement(SeesawBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
