import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { QuarteredHeartBody, layoutQuarteredHeart } from "./matrix-quartered-heart-quadrants.jsx";

export const id = "matrix-quartered-heart-quadrants";

const LIMITS = Object.freeze({ quadrants: 4, title: 24, description: 96 });

export const systemInstruction = `Show ${LIMITS.quadrants} peer pillars, principles, or core drivers as the four sculpted quadrants of a divided heart: top-left, top-right, bottom-left, and bottom-right, each carrying a centered circular icon badge and connecting by a marker and leader to its flanking title and description. Use for customer loyalty drivers, company culture values, product experience pillars, employee engagement foundations, or brand trust dimensions.
Give exactly ${LIMITS.quadrants} quadrants in reading order (top-left, top-right, bottom-left, bottom-right), preserving the supplied order. Each quadrant has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters stating specifically what that pillar delivers, and one icon id: a Tabler icon that fits (such as tabler:rocket, tabler:lifebuoy, tabler:shield-check, tabler:users, tabler:bulb, tabler:chart-line) or the thesvg-color logo of a named product, taking its -light variant when it has one. Quadrant areas are schematic and carry no numeric weight or axis ranking; never invent numbers, percentages, or dates.
${presentationInstruction("that names the four-part core model or framework")}`;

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
  const layout = layoutQuarteredHeart(parameters, measureText, options, localize);
  return { body: React.createElement(QuarteredHeartBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
