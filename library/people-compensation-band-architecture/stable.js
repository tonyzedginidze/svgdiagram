import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./people-compensation-band-architecture.jsx";

export const id = "people-compensation-band-architecture";
const gradesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 18},
  minimum: {"type": "number", "minimum": 0, "maximum": 100000000.0},
  midpoint: {"type": "number", "minimum": 0.001, "maximum": 100000000.0},
  maximum: {"type": "number", "minimum": 0.001, "maximum": 100000000.0},
};
const observationsFields = {
  id: {"type": "string", "minLength": 1, "maxLength": 12},
  grade: {"type": "string", "minLength": 1, "maxLength": 18},
  value: {"type": "number", "minimum": 0, "maximum": 100000000.0},
};
export const systemInstruction = `Build a salary-range staircase across job grades and place every incumbent at their observed salary. A midpoint notch and out-of-band markers reveal where pay policy and actual pay diverge. Supply grades in policy order with band minimum, midpoint and maximum. Supply salaries on the same full-time annual currency basis; each anonymous observation belongs to one grade. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 13},
    grades: { type: "array", minItems: 2, maxItems: 7, items: { type: "object", additionalProperties: false, properties: gradesFields, required: Object.keys(gradesFields) } },
    observations: { type: "array", minItems: 3, maxItems: 90, items: { type: "object", additionalProperties: false, properties: observationsFields, required: Object.keys(observationsFields) } },
  },
  required: ["unit", "grades", "observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 13 });
  const grades = requireList(input.grades, "grades", { min: 2, max: 7, noun: "grades" }).map((item, i) => {
    const field = `grades[${i}]`;
    requireKnownFields(item, field, gradesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 18 }),
      minimum: requiredNumber(item.minimum, field + ".minimum", { min: 0, max: 100000000.0 }),
      midpoint: requiredNumber(item.midpoint, field + ".midpoint", { min: 0.001, max: 100000000.0 }),
      maximum: requiredNumber(item.maximum, field + ".maximum", { min: 0.001, max: 100000000.0 }),
    };
  });
  requireDistinctText(grades.map(item => item.label), "grades labels");
  const observations = requireList(input.observations, "observations", { min: 3, max: 90, noun: "observations" }).map((item, i) => {
    const field = `observations[${i}]`;
    requireKnownFields(item, field, observationsFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: 12 }),
      grade: requiredExactText(item.grade, field + ".grade", { max: 18 }),
      value: requiredNumber(item.value, field + ".value", { min: 0, max: 100000000.0 }),
    };
  });

  if(grades.some(g=>g.minimum>=g.midpoint||g.midpoint>=g.maximum||!observations.some(o=>o.grade===g.label))||observations.some(o=>!grades.some(g=>g.label===o.grade))||new Set(observations.map(o=>o.id)).size!==observations.length) throw new TypeError("bands must surround their midpoints and each identified observation must belong to an occupied grade");
  return { ...presentationText(input), unit, grades, observations };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
