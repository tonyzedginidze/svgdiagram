import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./sankey-retention-branches.jsx";

export const id = "sankey-retention-branches";
const stagesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  count: {"type": "integer", "minimum": 1, "maximum": 1000000},
};
export const systemInstruction = `A trunk narrows after each recorded exit. Every exit has a name and an exact count. The final branch carries all remaining units. Supply an opening count, two to four sequential exits with positive integer counts, and the name of the retained outcome. The remaining count must be positive. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 14},
    count: {"type": "integer", "minimum": 1, "maximum": 1000000},
    remainingLabel: {"type": "string", "minLength": 1, "maxLength": 22},
    stages: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: stagesFields, required: Object.keys(stagesFields) } },
  },
  required: ["unit", "count", "remainingLabel", "stages"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: 14 });
  const count = requiredNumber(value.count, "count", { min: 1, max: 1000000, integer: true });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: 22 });
  const stages = requireList(value.stages, "stages", { min: 2, max: 4, noun: "stages" }).map((item, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(item, field, stagesFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
      count: requiredNumber(item.count, field + ".count", { min: 1, max: 1000000, integer: true }),
    };
  });
  requireDistinctText(stages.map(item => item.label), "stages labels");
  if (stages.reduce((sum, stage) => sum + stage.count, 0) >= count) throw new TypeError("stages: named exits must leave a positive retained count");
  return { ...presentationText(value), unit, count, remainingLabel, stages };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
