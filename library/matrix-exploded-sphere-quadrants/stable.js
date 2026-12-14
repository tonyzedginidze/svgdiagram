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
import { ExplodedSphereMatrixBody, layoutExplodedSphereMatrix } from "./matrix-exploded-sphere-quadrants.jsx";

export const id = "matrix-exploded-sphere-quadrants";

const LIMITS = Object.freeze({
  quadrants: 4,
  label: 16,
  title: 24,
  description: 88,
});

export const systemInstruction = `Show a four-part framework or 2x2 matrix as an exploded 3D sphere sliced into four symmetric quarter-dome quadrants around a crisp central cross-gap, paired with four outer corner detail cards. It suits four-pillar strategies, capability matrices, balanced scorecards, and operating frameworks.
quadrants holds exactly ${LIMITS.quadrants} quadrants in Z-order: 1 top-left, 2 top-right, 3 bottom-left, 4 bottom-right. Each quadrant has label (short 1–2 word caption drawn on the dome face, up to ${LIMITS.label} characters), title (full quadrant heading on its corner detail card, up to ${LIMITS.title} characters), description (concise explanation on the corner card, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:rocket, tabler:shield-check, tabler:bulb, or tabler:puzzle). Quadrant numbers (01–04) derive automatically; do not prefix labels or titles with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the matrix or framework")}`;

const quadrantSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    title: { type: "string", minLength: 1, maxLength: LIMITS.title },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "title", "description", "icon"],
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
      title: requiredText(q.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(q.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(q.icon, `${field}.icon`),
    };
  });
  requireDistinctText(quadrants.map((q) => q.title), "quadrants.title");
  return {
    ...presentationText(value),
    quadrants,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutExplodedSphereMatrix(parameters, measureText, renderOptions);
  return {
    body: React.createElement(ExplodedSphereMatrixBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
