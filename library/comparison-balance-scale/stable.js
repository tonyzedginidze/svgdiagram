import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BalanceScaleBody, layoutBalanceScale } from "./comparison-balance-scale.jsx";

export const id = "comparison-balance-scale";

const LIMITS = Object.freeze({ name: 22, description: 90, unit: 12, value: 1e12 });

export const systemInstruction = `Show two options weighed against each other on a balance scale: each option sits in a pan as an icon disc, and the beam tilts toward the heavier one by an angle derived from the two supplied values, with each option's name, value and description beside its pan. Use for weighted scores of two vendors, cost against benefit, votes or demand for two choices, risk against reward, or any two measured sides of one decision.
Give exactly two options, each with a name of 1 to ${LIMITS.name} characters, a description of 1 to ${LIMITS.description} characters saying what supports that side, value, the supplied non-negative measure of that side in one shared unit, and one icon id: a Tabler icon that fits (such as tabler:target, tabler:bulb, tabler:coin, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Give unit, up to ${LIMITS.unit} characters (such as points or votes), when the values have one. At least one value is above 0. Use only supplied values; never invent scores, weights or numbers.
${presentationInstruction("that names the decision")}`;

const optionProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", minimum: 0, maximum: LIMITS.value },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    options: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: optionProperties, required: ["name", "description", "value", "icon"] } },
  },
  required: ["options"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validOption(option, index) {
  const path = `options[${index}]`;
  requireKnownFields(option, path, optionProperties);
  return {
    name: requiredText(option.name, `${path}.name`, { max: LIMITS.name }),
    description: requiredText(option.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(option.value, `${path}.value`, { min: 0, max: LIMITS.value }),
    icon: requiredIcon(option.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sides = requireList(value.options, "options", { min: 2, max: 2, noun: "options" }).map(validOption);
  requireDistinctText(sides.map((side) => side.name), "option names");
  if (sides.every((side) => side.value === 0)) throw new TypeError("At least one option needs a value above 0");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), options: sides };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBalanceScale(parameters, measureText, options, localize);
  return { body: React.createElement(BalanceScaleBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
