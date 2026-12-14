import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { InterlacedChevronFramesBody, layoutInterlacedChevronFrames } from "./process-interlaced-chevron-frames.jsx";

export const id = "process-interlaced-chevron-frames";

const LIMITS = Object.freeze({
  stages: { min: 3, max: 5 },
  title: 28,
  description: 105,
});

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} sequential process stages as a horizontal cascade of thick rounded inverted-V chevron arches overlapping along a shared baseline, with bold stage numerals (01 to 0N) centered in each peak and an aligned heading and concise description column above each arch. It suits sequential multi-stage workflows such as enterprise customer onboarding, regulatory approval phases, quarterly capital planning, or manufacturing quality progression. Give stages in left-to-right execution order (01 to 0N), each with a distinct title (1 to ${LIMITS.title} characters) and a concise, informative description (1 to ${LIMITS.description} characters). Arch spans are equal and schematic; never invent numbers, percentages, or dates. ${presentationInstruction("that names the sequential process")}`;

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
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Arch accent", optional: true },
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
  requireDistinctText(stages.map(({ title }) => title), "stage titles");

  return {
    ...presentationText(value),
    stages,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInterlacedChevronFrames(parameters, measureText, options);
  return {
    body: React.createElement(InterlacedChevronFramesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
