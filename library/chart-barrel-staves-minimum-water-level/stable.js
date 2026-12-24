import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { BarrelStavesBody, layoutBarrelStaves } from "./chart-barrel-staves-minimum-water-level.jsx";

export const id = "chart-barrel-staves-minimum-water-level";

const LIMITS = Object.freeze({ staves: { min: 4, max: 8 }, label: 24, description: 60, valueLabel: 24, scoreMax: 1000 });

export const systemInstruction = `Show ${LIMITS.staves.min} to ${LIMITS.staves.max} factors as the staves across the front of a barrel, the law of the minimum: each stave as tall as its score on one shared scale, the rest of the barrel at full scale, and the water inside standing exactly at the lowest score, spilling over the shortest stave, which is named the limiting factor. Use for whatever is only as strong as its weakest part: team capability by skill, supply chain readiness by link, product launch readiness by workstream, plant growth by nutrient, security posture by control.
Give the staves in the order to show them from left to right, each with a label of 1 to ${LIMITS.label} characters naming the factor, a description of 1 to ${LIMITS.description} characters saying specifically what the score reflects, and a value: the factor's score on the request's scale, greater than 0 and at most scoreMax. Set scoreMax to the top of that scale (such as 5, 10 or 100), at most ${LIMITS.scoreMax}. Take every value and the scale from the request; never invent or estimate a score. The lowest value sets the water level; equal spacing shows order only.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what the values measure, such as Readiness score.
${presentationInstruction("that names what is held back by its weakest factor")}`;

const staveProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    staves: {
      type: "array", minItems: LIMITS.staves.min, maxItems: LIMITS.staves.max, description: "Factors from left to right, each drawn as a stave as tall as its score.",
      items: { type: "object", additionalProperties: false, properties: staveProperties, required: ["label", "description", "value"] },
    },
    scoreMax: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax, description: "Top of the scoring scale, the height of a full stave." },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  },
  required: ["staves", "scoreMax", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStave(stave, index, scoreMax) {
  const path = `staves[${index}]`;
  requireObject(stave, path);
  requireKnownFields(stave, path, staveProperties);
  const value = requiredNumber(stave.value, `${path}.value`, { min: 0, max: scoreMax });
  if (value === 0) throw new TypeError(`${path}.value must be greater than 0: a stave needs height`);
  return {
    label: requiredText(stave.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(stave.description, `${path}.description`, { max: LIMITS.description }),
    value,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const scoreMax = requiredNumber(value.scoreMax, "scoreMax", { min: 0, max: LIMITS.scoreMax });
  if (scoreMax === 0) throw new TypeError("scoreMax must be greater than 0: the top of the request's scale");
  const staves = requireList(value.staves, "staves", { ...LIMITS.staves, noun: "staves" }).map((stave, index) => validStave(stave, index, scoreMax));
  requireDistinctText(staves.map((stave) => stave.label), "stave labels");
  return { ...presentationText(value), staves, scoreMax, valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBarrelStaves(parameters, measureText, options, localize);
  return { body: React.createElement(BarrelStavesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
