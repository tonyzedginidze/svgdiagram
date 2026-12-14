import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./operating-model-customer-lifecycle.jsx";

export const id = "operating-model-customer-lifecycle";
const stagesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  owner: {"type": "string", "minLength": 1, "maxLength": 24},
  description: {"type": "string", "minLength": 1, "maxLength": 55},
};
const groupsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 24},
  description: {"type": "string", "minLength": 1, "maxLength": 52},
};
export const systemInstruction = `Customer-facing workstreams sit on shared operating capabilities. Each workstream names an accountable owner and the outcome the customer receives. Supply three or four lifecycle stages in customer order and two to four shared capabilities. The base supports every stage. Each capability includes its remit. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties: stagesFields, required: Object.keys(stagesFields) } },
    groups: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: groupsFields, required: Object.keys(groupsFields) } },
  },
  required: ["stages", "groups"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const stages = requireList(input.stages, "stages", { min: 3, max: 4, noun: "stages" }).map((item, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(item, field, stagesFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
      owner: requiredText(item.owner, field + ".owner", { max: 24 }),
      description: requiredText(item.description, field + ".description", { max: 55 }),
    };
  });
  requireDistinctText(stages.map(item => item.label), "stages labels");
  const groups = requireList(input.groups, "groups", { min: 2, max: 4, noun: "groups" }).map((item, i) => {
    const field = `groups[${i}]`;
    requireKnownFields(item, field, groupsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 24 }),
      description: requiredText(item.description, field + ".description", { max: 52 }),
    };
  });
  requireDistinctText(groups.map(item => item.label), "groups labels");
  return { ...presentationText(input), stages, groups };
}
export function render(parameters, { measureText, options }) {
  const layout = measure(parameters, measureText, options);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
