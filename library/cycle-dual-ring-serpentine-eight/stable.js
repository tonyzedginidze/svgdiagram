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
import { DualRingSerpentineBody, layoutDualRingSerpentine } from "./cycle-dual-ring-serpentine-eight.jsx";

export const id = "cycle-dual-ring-serpentine-eight";

const LIMITS = Object.freeze({
  stages: 8,
  label: 22,
  description: 84,
});

export const systemInstruction = `Show an eight-stage continuous lifecycle as twin tangent circular rings forming an S-serpentine wave: stages 01–04 arc across the upper half of the left ring and flow flush through the center tangency into stages 05–08 along the lower half of the right ring, with recessed neutral complementary tracks, numbered inner mini-pie dials (01–04 and 05–08), and eight aligned callout blocks flanking left and right. It suits two-phase eight-stage lifecycles such as discovery-to-delivery, acquisition-to-retention, build-to-operate, or planning-to-review cycles.
stages holds exactly ${LIMITS.stages} ordered stages (01–04 on the left ring and left column, 05–08 on the right ring and right column). Each stage has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:search, tabler:target, tabler:eye, tabler:database, tabler:bulb, tabler:puzzle, tabler:filter, or tabler:settings). Stage numbers (01–08) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the eight-stage serpentine cycle")}`;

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
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
      items: stageSchema,
    },
  },
  required: ["stages"],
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
  const rawStages = requireList(value.stages, "stages", {
    min: LIMITS.stages,
    max: LIMITS.stages,
    noun: "serpentine cycle stages",
  });
  const stages = rawStages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stages.label");
  return {
    ...presentationText(value),
    stages,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutDualRingSerpentine(parameters, measureText, renderOptions);
  return {
    body: React.createElement(DualRingSerpentineBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
