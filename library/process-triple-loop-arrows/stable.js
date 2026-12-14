import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TripleLoopBody, layoutTripleLoop } from "./process-triple-loop-arrows.jsx";

export const id = "process-triple-loop-arrows";

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 28 },
  description: { type: "string", minLength: 1, maxLength: 84 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a three-stage connected loop process where two outer circular arrows weave into and out of a larger central core loop, such as discovery-build-measure, plan-execute-review, or research-create-refine.
Give exactly three ordered stages in left, center, right order: each stage needs a title of 1 to 28 characters, a specific description of 1 to 84 characters, and a fitting Tabler icon (such as tabler:bulb, tabler:settings, tabler:target-arrow) or a thesvg-color logo for a named product or company. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STAGE_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireKnownFields(stage, field, STAGE_FIELDS);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: 28 }),
    description: requiredText(stage.description, `${field}.description`, { max: 84 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = requireList(value.stages, "stages", { min: 3, max: 3, noun: "stages" });
  return { ...presentationText(value), stages: list.map(validStage) };
}

export function render({ title, subtext, stages }, { measureText, options: renderOptions }) {
  const layout = layoutTripleLoop(stages, measureText, renderOptions);
  return {
    body: React.createElement(TripleLoopBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
