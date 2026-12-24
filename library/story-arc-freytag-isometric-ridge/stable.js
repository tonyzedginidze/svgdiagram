import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { FreytagRidgeBody, layoutFreytagRidge } from "./story-arc-freytag-isometric-ridge.jsx";

export const id = "story-arc-freytag-isometric-ridge";

const LIMITS = Object.freeze({ stages: 5, label: 22, description: 68 });

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Draw a five-stage narrative story arc (Freytag's pyramid) as a continuous isometric faceted ridge: entry terrace, ascending ramp, climax peak, falling slope, and resolution terrace. Suits storytelling frameworks, case studies, product turnarounds, and keynote narratives.
Give exactly ${LIMITS.stages} stages in narrative order (such as Exposition, Rising action, Climax, Falling action, Resolution), each with a distinct label of 1–${LIMITS.label} characters and a concise description of 1–${LIMITS.description} characters explaining what happens at that beat. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the story or narrative arc")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages,
      maxItems: LIMITS.stages,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["label", "description"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages, max: LIMITS.stages, noun: "story stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageProperties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFreytagRidge(parameters, measureText, options, localize);
  return {
    body: React.createElement(FreytagRidgeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
