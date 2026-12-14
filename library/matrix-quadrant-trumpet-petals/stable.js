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
import { QuadrantTrumpetBody, layoutQuadrantTrumpet } from "./matrix-quadrant-trumpet-petals.jsx";

export const id = "matrix-quadrant-trumpet-petals";

const LIMITS = Object.freeze({
  quadrants: 4,
  label: 24,
  description: 100,
});

export const systemInstruction = `Show a four-quadrant 2×2 matrix or strategic framework as a symmetric folded-paper trumpet blossom with four bright quarter-circle core petals carrying icons, eight darker folded-back outer trumpet wings, and four aligned callout blocks flanking left and right. It suits balanced scorecards, four-pillar strategies, capability quadrants, and four-domain operating models.
quadrants holds exactly ${LIMITS.quadrants} quadrants in reading order: top-left, top-right, bottom-left, bottom-right. Each quadrant has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:rocket, tabler:users, tabler:bulb, or tabler:puzzle). Quadrant numbers (01–04) derive automatically; do not prefix labels with numbers. Never invent numbers, scores, or metrics. ${presentationInstruction("that names the 2×2 matrix or framework")}`;

const quadrantSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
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
      items: quadrantSchema,
    },
  },
  required: ["quadrants"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawQuadrants = requireList(value.quadrants, "quadrants", {
    min: LIMITS.quadrants,
    max: LIMITS.quadrants,
    noun: "matrix quadrants",
  });
  const quadrants = rawQuadrants.map((q, index) => {
    const field = `quadrants[${index}]`;
    requireObject(q, field);
    requireKnownFields(q, field, quadrantSchema.properties);
    return {
      label: requiredText(q.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(q.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(q.icon, `${field}.icon`),
    };
  });
  requireDistinctText(quadrants.map((q) => q.label), "quadrants.label");
  return {
    ...presentationText(value),
    quadrants,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutQuadrantTrumpet(parameters, measureText, renderOptions);
  return {
    body: React.createElement(QuadrantTrumpetBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
