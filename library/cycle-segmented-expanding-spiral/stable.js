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
import { SegmentedSpiralBody, layoutSegmentedSpiral } from "./cycle-segmented-expanding-spiral.jsx";

export const id = "cycle-segmented-expanding-spiral";

const LIMITS = Object.freeze({
  stages: [6, 10],
  label: 24,
  description: 74,
});

export const systemInstruction = `Show ${LIMITS.stages[0]}–${LIMITS.stages[1]} progressive or iterative stages spiraling outward from a central core as a segmented expanding Archimedean spiral flanked by matched left and right callout columns. It suits product maturity models, multi-phase growth rollouts, capability expansion, and iterative lifecycle progressions.
stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from inner core (01) to outer rim. Each stage has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:bulb, tabler:compass, tabler:users, tabler:rocket, tabler:plug-connected, tabler:shield-check, or tabler:world). Stage numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or percentages. ${presentationInstruction("that names the progression or cycle")}`;

const stageSchema = {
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
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: stageSchema,
    },
  },
  required: ["stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages[0],
    max: LIMITS.stages[1],
    noun: "spiral stages",
  });
  const stages = rawStages.map((s, index) => {
    const field = `stages[${index}]`;
    requireObject(s, field);
    requireKnownFields(s, field, stageSchema.properties);
    return {
      label: requiredText(s.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(s.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(s.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((s) => s.label), "stages.label");
  return {
    ...presentationText(value),
    stages,
  };
}

export function render({ title, subtext, stages }, { measureText, options: renderOptions }) {
  const layout = layoutSegmentedSpiral({ stages }, measureText, renderOptions);
  return {
    body: React.createElement(SegmentedSpiralBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
