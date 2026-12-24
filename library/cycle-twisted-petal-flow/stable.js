import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TwistedPetalBody, layoutTwistedPetal } from "./cycle-twisted-petal-flow.jsx";

export const id = "cycle-twisted-petal-flow";

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show six to nine sequential stages of a continuous circular cycle or operating model as interlocking twisted S-curve petals around a labeled center medallion, paired with an icon-keyed detail grid.
Give a short center label of 1 to 22 characters naming the shared cycle or model. Give six to nine ordered stages in clockwise order, each with a title of 1 to 24 characters, a concise description of 1 to 68 characters, and a fitting Tabler icon (such as tabler:compass, tabler:bulb, tabler:target-arrow, tabler:users, tabler:puzzle, tabler:check, tabler:settings, tabler:chart-bar, tabler:trophy) or a thesvg-color logo for a named product or company. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the cycle")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: 22 },
    stages: {
      type: "array",
      minItems: 6,
      maxItems: 9,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STAGE_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["center", "stages"],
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
    title: requiredText(stage.title, `${field}.title`, { max: 24 }),
    description: requiredText(stage.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: 22 });
  const list = requireList(value.stages, "stages", { min: 6, max: 9, noun: "stages" });
  return { ...presentationText(value), center, stages: list.map(validStage) };
}

export function render({ title, subtext, center, stages }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutTwistedPetal({ center, stages }, measureText, renderOptions, localize);
  return {
    body: React.createElement(TwistedPetalBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
