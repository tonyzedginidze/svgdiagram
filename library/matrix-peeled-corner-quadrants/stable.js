import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { PeeledCornerMatrixBody, layoutPeeledCornerMatrix } from "./matrix-peeled-corner-quadrants.jsx";

export const id = "matrix-peeled-corner-quadrants";

const LIMITS = Object.freeze({
  quadrants: 4,
  label: 26,
  description: 108,
});

const quadrantProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show four equal-weight pillars, themes, or strategic quadrants in a compact 2x2 peeled-corner matrix flanked by four outer callout cards. " +
  "Quadrants read left-to-right across the top row (1, 2), then left-to-right across the bottom row (3, 4). " +
  `Give exactly ${LIMITS.quadrants} quadrants, each with a distinct label (1–${LIMITS.label} characters), ` +
  `a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Preserve the supplied order and wording; never invent metrics or dates. " +
  "Icons: use a fitting Tabler icon such as tabler:rocket, tabler:bolt, tabler:heart-handshake, tabler:chart-arrows-vertical, tabler:bulb or tabler:puzzle, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the four-part matrix or framework");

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
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["quadrants"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validQuadrant(quadrant, index) {
  const field = `quadrants[${index}]`;
  requireObject(quadrant, field);
  requireKnownFields(quadrant, field, quadrantProperties);
  return {
    label: requiredText(quadrant.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(quadrant.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(quadrant.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const quadrants = requireList(value.quadrants, "quadrants", {
    min: LIMITS.quadrants,
    max: LIMITS.quadrants,
    noun: "quadrants",
  }).map(validQuadrant);
  requireDistinctText(quadrants.map((q) => q.label), "Quadrant labels");
  return { ...presentationText(value), quadrants };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPeeledCornerMatrix(parameters, measureText);
  return {
    body: React.createElement(PeeledCornerMatrixBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
