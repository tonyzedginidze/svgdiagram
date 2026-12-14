import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
  requireChoice,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./framework-five-point-direction-owned-action-fields.jsx";
export const id = "framework-five-point-direction-owned-action-fields";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show a five-role review as a shared center surrounded by integrated pointed action fields. Supply center up to 32 characters, and exactly five groups with fixed internal ids less,more,stop,start,keep, each with translated name up to 20 characters and description up to 64 characters naming one specific proposed action. These identities mean do less, do more, stop, start and continue respectively. Preserve that semantic role, never infer completion or priority, and order fields clockwise less,more,start,keep,stop. The structure serves project retrospectives, service reviews and personal working practices. " +
  presentationInstruction("that names the review subject");
const roles = ["less", "more", "stop", "start", "keep"],
  groupProperties = {
    id: { type: "string", enum: roles },
    name: text(20),
    description: text(64),
  };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(32),
    groups: {
      type: "array",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: groupProperties,
        required: ["id", "name", "description"],
      },
    },
  },
  required: ["center", "groups"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 5,
    max: 5,
    noun: "review roles",
  }).map((g, i) => {
    requireKnownFields(g, `groups[${i}]`, groupProperties);
    return {
      id: requireChoice(g.id, `groups[${i}].id`, roles),
      name: requiredText(g.name, `groups[${i}].name`, { max: 20 }),
      description: requiredText(g.description, `groups[${i}].description`, {
        max: 64,
      }),
    };
  });
  if (new Set(groups.map((g) => g.id)).size !== 5)
    throw new TypeError("Each fixed review role must appear once");
  requireDistinctText(
    groups.map((g) => g.name),
    "Review role names",
  );
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 32 }),
    groups,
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
