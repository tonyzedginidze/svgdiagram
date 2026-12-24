import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./story-arc-decision-fold.jsx";

export const id = "story-arc-decision-fold";
const stagesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 30},
  description: {"type": "string", "minLength": 1, "maxLength": 72},
};
export const systemInstruction = `The before and after scenes face each other across the central decision that makes the change irreversible. Supply exactly three stages in order: the situation, the decision and the consequence. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties: stagesFields, required: Object.keys(stagesFields) } },
  },
  required: ["stages"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 3, max: 3, noun: "stages" }).map((item, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(item, field, stagesFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 30 }),
      description: requiredText(item.description, field + ".description", { max: 72 }),
    };
  });
  requireDistinctText(stages.map(item => item.label), "stages labels");
  return { ...presentationText(value), stages };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
