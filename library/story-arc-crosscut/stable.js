import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./story-arc-crosscut.jsx";

export const id = "story-arc-crosscut";
const stagesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 30},
  description: {"type": "string", "minLength": 1, "maxLength": 54},
  group: {"type": "string", "minLength": 1, "maxLength": 20},
};
export const systemInstruction = `Show a story edit that shifts between two supplied viewpoints or strands in telling order. Give four to six ordered stages. Each has a distinct scene label of 1–30 characters, a scene description of 1–54 characters, and group as the exact name of its viewpoint, 1–20 characters. Use exactly two distinct group names. Keep consecutive scenes in the same group when supplied. Never invent a scene, quotation or chronology for a supplied story. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 4, maxItems: 6, items: { type: "object", additionalProperties: false, properties: stagesFields, required: Object.keys(stagesFields) } },
  },
  required: ["stages"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 4, max: 6, noun: "stages" }).map((item, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(item, field, stagesFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 30 }),
      description: requiredText(item.description, field + ".description", { max: 54 }),
      group: requiredExactText(item.group, field + ".group", { max: 20 }),
    };
  });
  requireDistinctText(stages.map(item => item.label), "stages labels");
  const groups = [...new Set(stages.map(({ group }) => group))];
  if (groups.length !== 2) throw new TypeError("stages: supply exactly two viewpoint groups");
  requireDistinctText(groups, "viewpoint names");
  return { ...presentationText(value), stages };
}
export function render(parameters, { measureText, options }) {
  const layout = measure(parameters, measureText, options);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
