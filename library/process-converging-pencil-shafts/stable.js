import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ConvergingPencilBody, layoutConvergingPencil } from "./process-converging-pencil-shafts.jsx";

export const id = "process-converging-pencil-shafts";

const LIMITS = Object.freeze({ parts: { min: 3, max: 5 }, title: 24, description: 80, goal: 32 });

export const systemInstruction = `Show ${LIMITS.parts.min} to ${LIMITS.parts.max} parallel inputs, workstreams, disciplines, or pillars converging into one sharp unified outcome as vertical faceted colored pencil shafts fanning evenly at the top, bending inward through shaded 3D angled folds to fuse into a single multi-faceted pencil barrel, and tapering through a sharpened cedar-wood cone to a dark graphite point. Use for cross-functional launch streams, strategic pillars, decision inputs, creative workflows, or growth levers that focus into a single deliverable.
Give ${LIMITS.parts.min} to ${LIMITS.parts.max} parts in left-to-right order across the upper shafts. A part can combine contributors that deliver a shared input. Each part has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters stating specifically what that input contributes, and one icon id: a Tabler icon that fits (such as tabler:users, tabler:bulb, tabler:chart-pie, tabler:rocket, tabler:compass, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Add goal, 1 to ${LIMITS.goal} characters, only when the request names the unified outcome or deliverable at the pencil point. Shaft widths are schematic and carry no quantitative size; never invent numbers, percentages, or dates.
${presentationInstruction("that names the converging process, workstreams, or unified effort")}`;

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
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    parts: {
      type: "array",
      minItems: LIMITS.parts.min,
      maxItems: LIMITS.parts.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: partProperties,
        required: ["title", "description", "icon"],
      },
    },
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
  const goal = optionalText(value.goal, "goal", { max: LIMITS.goal });
  return {
    ...presentationText(value),
    ...(goal === undefined ? {} : { goal }),
    parts,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutConvergingPencil(parameters, measureText, options);
  return { body: React.createElement(ConvergingPencilBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
