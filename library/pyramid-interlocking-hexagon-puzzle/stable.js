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
import { HexagonPuzzlePyramidBody, layoutHexagonPuzzlePyramid } from "./pyramid-interlocking-hexagon-puzzle.jsx";

export const id = "pyramid-interlocking-hexagon-puzzle";

const LIMITS = Object.freeze({
  levels: 6,
  label: 24,
  description: 100,
});

export const systemInstruction = `Show a six-part interlocking hierarchy as a 1-2-3 triangular pyramid of rounded pointy-top hexagons joined by jigsaw puzzle tabs and sockets along every shared edge, with centered icons and numerals inside each tile and six paired callout blocks flanking left and right. It suits capability pyramids, readiness frameworks, strategic stacks, and interconnected multi-tier models.
levels holds exactly ${LIMITS.levels} ordered tiles from apex to base: 1 (apex peak), 2–3 (middle row left to right), and 4–6 (foundation base row left to right). Each level has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:award, tabler:shield-check, tabler:plug, tabler:database, tabler:cpu, or tabler:users). Tile numbers (1–6) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the hexagon puzzle pyramid")}`;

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
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawLevels = requireList(value.levels, "levels", {
    min: LIMITS.levels,
    max: LIMITS.levels,
    noun: "pyramid hexagon tiles",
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
  const layout = layoutHexagonPuzzlePyramid(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(HexagonPuzzlePyramidBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
