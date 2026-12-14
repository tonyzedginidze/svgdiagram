import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedFishBody, layoutFoldedFish } from "./process-folded-fish-stages.jsx";

export const id = "process-folded-fish-stages";

const ANCHOR_FIELDS = {
  label: { type: "string", minLength: 1, maxLength: 20 },
};

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 20 },
  description: { type: "string", minLength: 1, maxLength: 62 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a directional three-to-five stage progression from an opening subject or trigger (tail fin) through accordion-folded work stages (fish body panels) to a culminating outcome (fish head).
Give subject.label (1 to 20 characters) naming the starting trigger or input, outcome.label (1 to 20 characters) naming the end result, and three to five ordered stages, each with a title of 1 to 20 characters, a concise description of 1 to 62 characters, and a fitting Tabler icon (such as tabler:hourglass, tabler:target-arrow, tabler:bulb, tabler:settings) or a thesvg-color logo for a named product or company. Keep stage 1's description brief since the tail-side panel is narrower. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the progression")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: {
      type: "object",
      additionalProperties: false,
      properties: ANCHOR_FIELDS,
      required: ["label"],
    },
    outcome: {
      type: "object",
      additionalProperties: false,
      properties: ANCHOR_FIELDS,
      required: ["label"],
    },
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STAGE_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["subject", "outcome", "stages"],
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
    title: requiredText(stage.title, `${field}.title`, { max: 20 }),
    description: requiredText(stage.description, `${field}.description`, { max: 62 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.subject, "subject", ANCHOR_FIELDS);
  requireKnownFields(value.outcome, "outcome", ANCHOR_FIELDS);
  const list = requireList(value.stages, "stages", { min: 3, max: 5, noun: "stages" });
  return {
    ...presentationText(value),
    subject: { label: requiredText(value.subject.label, "subject.label", { max: 20 }) },
    outcome: { label: requiredText(value.outcome.label, "outcome.label", { max: 20 }) },
    stages: list.map(validStage),
  };
}

export function render({ title, subtext, subject, outcome, stages }, { measureText, options: renderOptions }) {
  const layout = layoutFoldedFish({ subject, outcome, stages }, measureText, renderOptions);
  return {
    body: React.createElement(FoldedFishBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
