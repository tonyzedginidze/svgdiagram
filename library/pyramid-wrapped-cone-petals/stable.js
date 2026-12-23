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
import { WrappedConePyramidBody, layoutWrappedConePyramid } from "./pyramid-wrapped-cone-petals.jsx";

export const id = "pyramid-wrapped-cone-petals";

const LIMITS = Object.freeze({
  levels: 5,
  label: 24,
  description: 96,
});

export const systemInstruction = `Show a five-level schematic pyramid ordered from apex (top) to base (bottom) as overlapping origami-wrapped conical ribbon layers alternating left and right around a unified sculpted cone, with icons on each exposed layer face and aligned numbered callouts flanking left and right. It suits strategic hierarchies, capability pyramids, Maslow-style priority stacks, and five-tier operating models.
levels holds exactly ${LIMITS.levels} ordered levels from top (apex, 01) to bottom (broadest base, 05). Each level has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:trophy, tabler:settings, tabler:network, tabler:hand-click, or tabler:users). Level numbers (01–05) derive automatically; do not prefix labels with numbers. Never invent numbers, shares, or metrics. ${presentationInstruction("that names the pyramid or hierarchy")}`;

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
      minItems: LIMITS.levels,
      maxItems: LIMITS.levels,
      items: levelSchema,
    },
  },
  required: ["levels"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawLevels = requireList(value.levels, "levels", {
    min: LIMITS.levels,
    max: LIMITS.levels,
    noun: "pyramid levels",
  });
  const levels = rawLevels.map((lvl, index) => {
    const field = `levels[${index}]`;
    requireObject(lvl, field);
    requireKnownFields(lvl, field, levelSchema.properties);
    return {
      label: requiredText(lvl.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(lvl.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(lvl.icon, `${field}.icon`),
    };
  });
  requireDistinctText(levels.map((l) => l.label), "levels.label");
  return {
    ...presentationText(value),
    levels,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label }) {
  const layout = layoutWrappedConePyramid(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(WrappedConePyramidBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
