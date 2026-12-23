import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedCornerFunnelBody, layoutFoldedCornerFunnel } from "./funnel-folded-corner-layers.jsx";

export const id = "funnel-folded-corner-layers";

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 28 },
  description: { type: "string", minLength: 1, maxLength: 72 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: { type: "string", minLength: 1, maxLength: 12 },
};

export const systemInstruction = `Show three to five ordered stages of a narrowing funnel, such as a sales pipeline, hiring process, marketing conversion, or customer onboarding. Layer widths are schematic and show stage order, not quantitative proportions; the drawing visibly labels its schematic shape.
Give each stage a title of 1 to 28 characters, a specific description of 1 to 72 characters, and a fitting Tabler icon (such as tabler:speakerphone, tabler:search, tabler:clipboard-check, tabler:target-arrow) or a thesvg-color logo for a named product or company. Give an optional value of 1 to 12 characters only when the request supplies a figure, count, or percentage for every stage; preserve its units and meaning, never invent numbers, and give a value for every stage or for none. ${presentationInstruction("that names the funnel")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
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
  const value = optionalText(stage.value, `${field}.value`, { max: 12 });
  return {
    title: requiredText(stage.title, `${field}.title`, { max: 28 }),
    description: requiredText(stage.description, `${field}.description`, { max: 72 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
    ...(value !== undefined && { value }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = requireList(value.stages, "stages", { min: 3, max: 5, noun: "stages" });
  const stages = list.map(validStage);
  requireAllOrNone(stages, "value", "Give a value for every stage or for none");
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options: renderOptions, label }) {
  const layout = layoutFoldedCornerFunnel(stages, measureText, renderOptions, label);
  return {
    body: React.createElement(FoldedCornerFunnelBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
