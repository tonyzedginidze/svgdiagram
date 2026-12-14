import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./process-stage-owned-input-accumulation-band.jsx";
export const id = "process-stage-owned-input-accumulation-band";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const identity = text(24);
export const systemInstruction =
  "Show three to five ordered stages in a continuous developing workstream, with one exact stage-owned input joining from above at each stage. Every stage has internal id up to 24 characters, title up to 24 characters and description up to 54 characters describing its proposed developed state. Every input has stage referencing an exact supplied stage id, label up to 24 characters and description up to 44 characters naming the resource, information or request consumed there. Give exactly one input per stage, preserving stage order; input list order does not change ownership. The constant-width band shows sequential assembly, not cumulative numeric amount, guaranteed results or completion. Suitable for proposals, onboarding plans and service assembly. " +
  presentationInstruction("that names the developing work");
const stageProperties = {
    id: identity,
    title: text(24),
    description: text(54),
  },
  inputProperties = { stage: identity, label: text(24), description: text(44) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["id", "title", "description"],
      },
    },
    inputs: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: inputProperties,
        required: ["stage", "label", "description"],
      },
    },
  },
  required: ["stages", "inputs"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 5,
    noun: "stages",
  }).map((s, i) => {
    requireKnownFields(s, `stages[${i}]`, stageProperties);
    return {
      id: requiredExactText(s.id, `stages[${i}].id`, { max: 24 }),
      title: requiredText(s.title, `stages[${i}].title`, { max: 24 }),
      description: requiredText(s.description, `stages[${i}].description`, {
        max: 54,
      }),
    };
  });
  if (new Set(stages.map((s) => s.id)).size !== stages.length)
    throw new TypeError("Stage identities must be distinct");
  requireDistinctText(
    stages.map((s) => s.title),
    "Stage titles",
  );
  const inputs = requireList(value.inputs, "inputs", {
    min: 3,
    max: 5,
    noun: "stage-owned inputs",
  }).map((n, i) => {
    requireKnownFields(n, `inputs[${i}]`, inputProperties);
    const stage = requiredExactText(n.stage, `inputs[${i}].stage`, { max: 24 });
    if (!stages.some((s) => s.id === stage))
      throw new TypeError("Input must reference an exact supplied stage");
    return {
      stage,
      label: requiredText(n.label, `inputs[${i}].label`, { max: 24 }),
      description: requiredText(n.description, `inputs[${i}].description`, {
        max: 44,
      }),
    };
  });
  if (
    inputs.length !== stages.length ||
    new Set(inputs.map((n) => n.stage)).size !== stages.length
  )
    throw new TypeError("Every stage needs exactly one owned input");
  return { ...presentationText(value), stages, inputs };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
