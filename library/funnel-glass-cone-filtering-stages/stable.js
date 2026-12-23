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
import { GlassConeFunnelBody, layoutGlassConeFunnel } from "./funnel-glass-cone-filtering-stages.jsx";

export const id = "funnel-glass-cone-filtering-stages";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 26, description: 110 });

export const systemInstruction =
  `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages of a qualitative filtering funnel as nested bowl-shaped tiers inside a sculpted curved-wall 3D funnel, numbered 01 to 0${LIMITS.stages.max} from top to bottom with downward arrow-tabs linking each tier and alternating left/right callout columns. ` +
  "Use for recruiting pipelines, sales qualification funnels, product discovery filters, or triage workflows. " +
  `Give stages in top-to-bottom filtering order, each with a title of 1 to ${LIMITS.title} characters and a specific description of 1 to ${LIMITS.description} characters explaining what happens at that stage. ` +
  "Funnel taper is schematic and encodes no quantities; never invent counts, percentages, or dates that were not supplied. " +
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
  const layout = layoutGlassConeFunnel(parameters, measureText, options, label);
  return {
    body: React.createElement(GlassConeFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
