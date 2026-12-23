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
import { FacetedPyramidBody, layoutFacetedPyramid } from "./pyramid-faceted-3d-layers-callouts.jsx";

export const id = "pyramid-faceted-3d-layers-callouts";

const LIMITS = Object.freeze({
  levels: [4, 6],
  label: 16,
  title: 28,
  description: 84,
});

export const systemInstruction = `Show a hierarchical model as a 3D faceted stacked pyramid of ${LIMITS.levels[0]}–${LIMITS.levels[1]} tiers ordered from apex (top) to foundation (bottom), with horizontal leaders linking each tier to a numbered detail card on the right. It suits strategic planning pyramids, organizational hierarchies, maturity models, defense-in-depth architectures, and brand hierarchies. levels holds ${LIMITS.levels[0]}–${LIMITS.levels[1]} tiers from top (apex) to bottom (base). Each level has label (short 1–2 word caption drawn on the pyramid face, up to ${LIMITS.label} characters), title (full tier heading on the right detail card, up to ${LIMITS.title} characters), description (concise explanation on the right card, up to ${LIMITS.description} characters), and icon (a Tabler icon such as tabler:target-arrow, tabler:chart-bar, tabler:bulb, tabler:settings, tabler:users-group, or tabler:shield-check). Tier numbers (1, 2, ...) derive automatically from top to bottom; do not prefix titles with numbers. ${presentationInstruction("that names the hierarchy or framework")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const levelSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["label", "title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: { type: "array", items: levelSchema, minItems: LIMITS.levels[0], maxItems: LIMITS.levels[1] },
  },
  required: ["levels"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.levels, "levels", { min: LIMITS.levels[0], max: LIMITS.levels[1], noun: "pyramid levels" });
  const levels = v.levels.map((level, index) => {
    const field = `levels[${index}]`;
    requireObject(level, field);
    requireKnownFields(level, field, levelSchema.properties);
    return {
      label: requiredText(level.label, `${field}.label`, { max: LIMITS.label }),
      title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(level.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(level.icon, `${field}.icon`),
    };
  });
  requireDistinctText(levels.map((level) => level.title), "levels.title");
  return {
    ...presentationText(v),
    levels,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label }) {
  const layout = layoutFacetedPyramid(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(FacetedPyramidBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
