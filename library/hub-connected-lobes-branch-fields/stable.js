import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./hub-connected-lobes-branch-fields.jsx";
export const id = "hub-connected-lobes-branch-fields";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show four to six named branches as integrated connected lobes growing from one shared core. Supply center up to 32 characters, and branches each with name up to 24 characters and description up to 58 characters. All branches belong directly to the shared core; preserve their supplied clockwise order from the top. Continuous necks express this common membership only, not flow, measured contribution or priority. Suitable for shared services, campaign offerings and community programs. " +
  presentationInstruction("that names the shared offering");
const properties = { name: text(24), description: text(58) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(32),
    branches: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["name", "description"],
      },
    },
  },
  required: ["center", "branches"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const branches = requireList(value.branches, "branches", {
    min: 4,
    max: 6,
    noun: "branches",
  }).map((b, i) => {
    requireKnownFields(b, `branches[${i}]`, properties);
    return {
      name: requiredText(b.name, `branches[${i}].name`, { max: 24 }),
      description: requiredText(b.description, `branches[${i}].description`, {
        max: 58,
      }),
    };
  });
  requireDistinctText(
    branches.map((b) => b.name),
    "Branch names",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 32 }),
    branches,
  };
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
