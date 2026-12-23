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
  requiredText,
} from "svgdiagram-ai/kit";
import { HollowRingFunnelBody, layoutHollowRingFunnel } from "./funnel-hollow-ring-tiers.jsx";

export const id = "funnel-hollow-ring-tiers";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 28, description: 110 });

export const systemInstruction =
  `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages of a qualitative funnel as stacked hollow 3D frustum rings tapering down a shared vertical axis, each numbered on its front wall with a horizontal callout to its title and description on the right. ` +
  "Use for sales or demand funnels, recruiting pipelines, product discovery funnels, or customer onboarding sequences. " +
  `Give stages in top-to-bottom funnel order, each with a title of 1 to ${LIMITS.title} characters and a specific description of 1 to ${LIMITS.description} characters explaining what happens at that stage. ` +
  "Ring taper is schematic and encodes no quantities; never invent counts, percentages, or dates that were not supplied. " +
  presentationInstruction("that names the funnel");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["title", "description"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Funnel", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutHollowRingFunnel(parameters, measureText, options, label);
  return {
    body: React.createElement(HollowRingFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
