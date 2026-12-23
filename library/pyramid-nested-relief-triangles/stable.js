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
import { NestedReliefPyramidBody, layoutNestedReliefPyramid } from "./pyramid-nested-relief-triangles.jsx";

export const id = "pyramid-nested-relief-triangles";

const LIMITS = Object.freeze({
  levels: [4, 6],
  label: 24,
  description: 96,
});

export const systemInstruction = `Show a ${LIMITS.levels[0]}–${LIMITS.levels[1]} level hierarchy as nested concentric rounded triangles stacked forward like stepped paper-cut relief layers from the widest foundation base (level 1) to the front apex peak (top level), with centerline icons inside each exposed band and alternating numbered callout blocks flanking left and right. It suits maturity models, capability pyramids, progressive value ladders, and layered frameworks.
levels holds ${LIMITS.levels[0]}–${LIMITS.levels[1]} ordered levels from foundation base (first) to apex peak (last). Each level has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:rocket, tabler:bolt, tabler:users, tabler:trending-up, tabler:shield-check, or tabler:award). Level numbers (1–${LIMITS.levels[1]}) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the pyramid hierarchy")}`;

const levelSchema = {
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
    levels: {
      type: "array",
      minItems: LIMITS.levels[0],
      maxItems: LIMITS.levels[1],
      items: levelSchema,
    },
  },
  required: ["levels"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawLevels = requireList(value.levels, "levels", {
    min: LIMITS.levels[0],
    max: LIMITS.levels[1],
    noun: "pyramid levels",
  });
  const levels = rawLevels.map((level, index) => {
    const field = `levels[${index}]`;
    requireObject(level, field);
    requireKnownFields(level, field, levelSchema.properties);
    return {
      label: requiredText(level.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(level.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(level.icon, `${field}.icon`),
    };
  });
  requireDistinctText(levels.map((level) => level.label), "levels.label");
  return {
    ...presentationText(value),
    levels,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label }) {
  const layout = layoutNestedReliefPyramid(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(NestedReliefPyramidBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
