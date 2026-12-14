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
import { layoutPrism, PrismBody } from "./framework-triangular-prism-three-perspective-faces.jsx";

export const id = "framework-triangular-prism-three-perspective-faces";

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

export const systemInstruction =
  "Show one subject seen from three peer perspectives as a standing solid triangular prism built from three plates around a sunken court. " +
  "Suitable for desirability, feasibility and viability of an idea; people, process and technology of a change; customer, team and business views of a service. " +
  "Supply center up to 30 characters naming the shared subject, drawn on the court floor. " +
  "Supply exactly three groups, each with name up to 18 characters and description up to 44 characters: a specific statement of what that perspective asks or contributes for this subject. " +
  "The first group takes the left front plate, the second the right front plate and the third the back plate, labelled on its inner wall across the court; placement is structural, not a ranking, dependency or measured weight. " +
  presentationInstruction("that names the subject being examined");

const properties = { name: text(18), description: text(44) };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(30),
    groups: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["name", "description"],
      },
    },
  },
  required: ["center", "groups"],
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { min: 3, max: 3, noun: "prism perspectives" }).map((group, index) => {
    requireKnownFields(group, `groups[${index}]`, properties);
    return {
      name: requiredText(group.name, `groups[${index}].name`, { max: 18 }),
      description: requiredText(group.description, `groups[${index}].description`, { max: 44 }),
    };
  });
  requireDistinctText(groups.map((group) => group.name), "Perspective names");
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: 30 }),
    groups,
  };
}

export function render(parameters, { measureText }) {
  const layout = layoutPrism(parameters, measureText);
  return {
    body: React.createElement(PrismBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, validate, render };
