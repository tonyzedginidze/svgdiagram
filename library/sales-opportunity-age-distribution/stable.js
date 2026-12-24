import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { OpportunityAgeBody, layoutOpportunityAge } from "./sales-opportunity-age-distribution.jsx";

export const id = "sales-opportunity-age-distribution";
const stagesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 19},
  target: {"type": "number", "minimum": 0.01, "maximum": 10000},
};
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 25},
  stage: {"type": "string", "minLength": 1, "maxLength": 19},
  days: {"type": "number", "minimum": 0, "maximum": 10000},
};
export const systemInstruction = `Compare the age of individual open opportunities with their current stage thresholds on one day scale. Use for sales pipelines, applications or staged queues. Supply 2 to 6 stages in pipeline order, each with a distinct exact label up to 19 characters and a target age from 0.01 to 10000 days. Supply 4 to 75 rows, each with a distinct opportunity label up to 25 characters, its exact stage label, and elapsed days from 0 to 10000. Keep known empty stages. An opportunity is over target only when its age exceeds its stage target. Never invent an opportunity, stage, age or target. ${presentationInstruction("that names the observed pipeline")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", additionalProperties: false, properties: stagesFields, required: Object.keys(stagesFields) } },
    rows: { type: "array", minItems: 4, maxItems: 75, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["stages", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const stages = requireList(input.stages, "stages", { min: fields.stages.minItems, max: fields.stages.maxItems, noun: "stages" }).map((item, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(item, field, stagesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: stagesFields.label.maxLength }),
      target: requiredNumber(item.target, field + ".target", { min: stagesFields.target.minimum, max: stagesFields.target.maximum }),
    };
  });
  const names = new Set(stages.map(({ label }) => label));
  requireDistinctText(stages.map(({ label }) => label), "stage labels");
  const rows = requireList(input.rows, "rows", { min: fields.rows.minItems, max: fields.rows.maxItems, noun: "opportunities" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    const stage = requiredExactText(item.stage, field + ".stage", { max: rowsFields.stage.maxLength });
    if (!names.has(stage)) throw new TypeError(field + ".stage must name a supplied stage");
    return { label: requiredText(item.label, field + ".label", { max: rowsFields.label.maxLength }), stage,
      days: requiredNumber(item.days, field + ".days", { min: rowsFields.days.minimum, max: rowsFields.days.maximum }) };
  });
  requireDistinctText(rows.map(({ label }) => label), "opportunity labels");
  return { ...presentationText(input), stages, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutOpportunityAge(parameters, measureText, options, localize);
  return { body: React.createElement(OpportunityAgeBody, { layout, localize }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
