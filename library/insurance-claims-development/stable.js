import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText,
  requiredExactText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ClaimsDevelopmentBody, layoutClaimsDevelopment, observedClaimsRows } from "./insurance-claims-development.jsx";

export const id = "insurance-claims-development";
const cohortsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 15},
};
const observationsFields = {
  cohort: {"type": "string", "minLength": 1, "maxLength": 15},
  ageIndex: {"type": "integer", "minimum": 1, "maximum": 7},
  value: {"type": "number", "minimum": 0.001, "maximum": 1000000000.0},
};
export const systemInstruction = `Separate observed cumulative paid claims from projected development for a claims book, coverage cohort, or insurance portfolio. Give one monetary unit up to 10 characters, three to seven cohorts oldest first with distinct labels up to 15 characters, and a complete observed upper triangle of six to twenty-eight observations. Each observation names the exact supplied cohort, a consecutive whole ageIndex starting at 1, and a cumulative paid value from 0.001 to 1,000,000,000. The oldest cohort has one observed cell per cohort, and each younger cohort has one fewer. Amounts within each cohort increase or stay level. Use the same age spacing, scope, and unit, with the oldest cohort's latest age treated as ultimate and no extra tail factor. Project only from the supplied observed cells. ${presentationInstruction("that names the coverage or claims portfolio")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    cohorts: { type: "array", minItems: 3, maxItems: 7, items: { type: "object", additionalProperties: false, properties: cohortsFields, required: Object.keys(cohortsFields) } },
    observations: { type: "array", minItems: 6, maxItems: 28, items: { type: "object", additionalProperties: false, properties: observationsFields, required: Object.keys(observationsFields) } },
  },
  required: ["unit", "cohorts", "observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const cohorts = requireList(input.cohorts, "cohorts", { min: 3, max: 7, noun: "cohorts" }).map((item, i) => {
    const field = `cohorts[${i}]`;
    requireKnownFields(item, field, cohortsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: cohortsFields.label.maxLength }),
    };
  });
  requireDistinctText(cohorts.map(item => item.label), "cohort labels");
  const observations = requireList(input.observations, "observations", { min: 6, max: 28, noun: "observations" }).map((item, i) => {
    const field = `observations[${i}]`;
    requireKnownFields(item, field, observationsFields);
    return {
      cohort: requiredExactText(item.cohort, field + ".cohort", { max: observationsFields.cohort.maxLength }),
      ageIndex: requiredNumber(item.ageIndex, field + ".ageIndex", { min: 1, max: 7, integer: true }),
      value: requiredNumber(item.value, field + ".value", { min: 0.001, max: 1000000000.0 }),
    };
  });

  const n = cohorts.length;
  if (observations.length !== n * (n + 1) / 2) throw new TypeError("Supply a complete observed upper triangle");
  for (const [i, { label, row }] of observedClaimsRows(cohorts, observations).entries()) {
    if (row.length !== n - i || row.some(({ ageIndex, value }, j) => ageIndex !== j + 1 || (j > 0 && value < row[j - 1].value))) {
      throw new TypeError(label + " needs consecutive nondecreasing positive observations up to its observed diagonal");
    }
  }
  return { ...presentationText(input), unit, cohorts, observations };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutClaimsDevelopment(parameters, measureText, options, localize);
  return { body: React.createElement(ClaimsDevelopmentBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
