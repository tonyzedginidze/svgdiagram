import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SailboatBody, layoutSailboat } from "./framework-sailboat-sail-panels.jsx";

export const id = "framework-sailboat-sail-panels";

const LIMITS = Object.freeze({ parts: { min: 3, max: 6 }, title: 24, description: 80, driving: 28 });

export const systemInstruction = `Show ${LIMITS.parts.min} to ${LIMITS.parts.max} parts that together move one effort forward as the cloth panels of a sailboat's two sails: the first half of the parts fill the mainsail from top to bottom, labelled to its left, and the rest fill the jib from top to bottom, labelled to its right. Use for what drives a business forward, the roles of a team, the capabilities behind a product launch, or the habits that keep a project moving.
Copy supplied part names and their sequence. The renderer splits that one array between the two sails. Each part has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the part contributes, and one icon id: a Tabler icon that fits (such as tabler:users, tabler:chart-line, tabler:bulb, tabler:compass, tabler:rocket, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Add drivingLabel, 1 to ${LIMITS.driving} characters, only when the request names the outside force that fills the sails (such as Market demand); it labels the wind. Panel sizes are schematic; never invent numbers.
${presentationInstruction("that names what the boat moves forward")}`;

const partProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    drivingLabel: { type: "string", minLength: 1, maxLength: LIMITS.driving },
    parts: { type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max, items: { type: "object", additionalProperties: false, properties: partProperties, required: ["title", "description", "icon"] } },
  },
  required: ["parts"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPart(part, index) {
  const path = `parts[${index}]`;
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  return {
    title: requiredText(part.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(part.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(part.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map(validPart);
  requireDistinctText(parts.map((part) => part.title), "part titles");
  return {
    ...presentationText(value),
    ...(value.drivingLabel === undefined ? {} : { drivingLabel: requiredText(value.drivingLabel, "drivingLabel", { max: LIMITS.driving }) }),
    parts,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSailboat(parameters, measureText, options, localize);
  return { body: React.createElement(SailboatBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
