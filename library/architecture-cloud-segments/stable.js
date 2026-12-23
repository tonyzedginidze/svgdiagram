import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CloudBody, layoutCloud } from "./architecture-cloud-segments.jsx";

export const id = "architecture-cloud-segments";

const LIMITS = Object.freeze({ parts: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.parts.min} to ${LIMITS.parts.max} peer parts of one cloud as the vertical slices of a solid cloud: each slice holds one part's icon and title, with a line dropping from it to the part's description beneath. Use for the services of a cloud platform, the modules of a SaaS product, the tiers of a hosted architecture, or ideas gathered in one shared space.
Give the parts in the order supplied, left to right across the cloud, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the part does or provides, and one icon id: a Tabler icon that fits (such as tabler:server, tabler:database, tabler:lock, tabler:chart-bar, tabler:users, tabler:bulb) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent numbers.
${presentationInstruction("that names the cloud")}`;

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
  return { ...presentationText(value), parts };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutCloud(parameters, measureText, options, label);
  return { body: React.createElement(CloudBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
