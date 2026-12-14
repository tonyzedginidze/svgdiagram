import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { JigsawPencilBody, layoutJigsawPencil } from "./list-jigsaw-pencil-pieces.jsx";

export const id = "list-jigsaw-pencil-pieces";

const LIMITS = Object.freeze({ parts: { min: 3, max: 6 }, title: 24, description: 100 });

export const systemInstruction = `Show ${LIMITS.parts.min} to ${LIMITS.parts.max} parts of one piece of work as an upright pencil whose body is a stack of interlocking jigsaw pieces, one piece per part with its icon inside, and each part's title and description beside the pencil, alternating right and left. Use for the components of a proposal, a brief, a lesson plan, a writing guide, a content strategy, or any set of parts that fit together into one result.
Give the parts top to bottom, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the part holds or does, and one icon id: a Tabler icon that fits (such as tabler:target, tabler:users, tabler:flask, tabler:coin, tabler:chart-line, tabler:file-text) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent numbers or dates.
${presentationInstruction("that names the whole the parts make")}`;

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
  requireKnownFields(part, path, partProperties);
  return {
    title: requiredText(part.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(part.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(part.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map(validPart);
  requireDistinctText(parts.map((part) => part.title), "part titles");
  return { ...presentationText(value), parts };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutJigsawPencil(parameters, measureText, options);
  return { body: React.createElement(JigsawPencilBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
