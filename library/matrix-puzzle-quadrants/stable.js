import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { PuzzleQuadrantsBody, layoutPuzzleQuadrants } from "./matrix-puzzle-quadrants.jsx";

export const id = "matrix-puzzle-quadrants";

const LIMITS = Object.freeze({ quadrants: 4, title: 26, description: 96 });

export const systemInstruction = `Show ${LIMITS.quadrants} interdependent pillars, functions, or components as four interlocking 3D jigsaw puzzle pieces arranged in a 2x2 square: top-left, top-right, bottom-left, and bottom-right, each carrying a centered circular icon badge and connecting by a marker and leader to its flanking title and description. Use for go-to-market alignment, operating model pillars, strategic dimensions, product capabilities, or cross-functional responsibilities that fit together into one whole.
Give exactly ${LIMITS.quadrants} quadrants in reading order (top-left, top-right, bottom-left, bottom-right), preserving the supplied order. Each quadrant has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters stating specifically what that part contributes, and one icon id: a Tabler icon that fits (such as tabler:compass, tabler:speakerphone, tabler:briefcase, tabler:trending-up, tabler:bulb, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Piece areas are schematic and imply no numeric weight, rank, sequence, or axis coordinates; never invent numbers, percentages, or dates.
${presentationInstruction("that names the four-part whole the pieces form")}`;

const quadrantProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    quadrants: {
      type: "array",
      minItems: LIMITS.quadrants,
      maxItems: LIMITS.quadrants,
      items: {
        type: "object",
        additionalProperties: false,
        properties: quadrantProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["quadrants"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validQuadrant(quadrant, index) {
  const path = `quadrants[${index}]`;
  requireObject(quadrant, path);
  requireKnownFields(quadrant, path, quadrantProperties);
  return {
    title: requiredText(quadrant.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(quadrant.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(quadrant.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const quadrants = requireList(value.quadrants, "quadrants", { min: LIMITS.quadrants, max: LIMITS.quadrants, noun: "quadrants" }).map(validQuadrant);
  requireDistinctText(quadrants.map((quadrant) => quadrant.title), "quadrant titles");
  return { ...presentationText(value), quadrants };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPuzzleQuadrants(parameters, measureText, options, localize);
  return { body: React.createElement(PuzzleQuadrantsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
