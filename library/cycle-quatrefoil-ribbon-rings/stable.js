import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { QuatrefoilRibbonBody, layoutQuatrefoilRibbon } from "./cycle-quatrefoil-ribbon-rings.jsx";

export const id = "cycle-quatrefoil-ribbon-rings";

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show four recurring stages as a 2x2 woven quatrefoil ribbon knot with a sculpted teardrop icon medallion inside each loop and four aligned outer corner callout cards.
Supply exactly 4 stages in clockwise order starting from top-left (top-left, top-right, bottom-right, bottom-left).
Give each stage a concise title (1 to 24 characters), a short description (1 to 68 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the cycle")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: 4,
      maxItems: 4,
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
    title: requiredText(stage.title, `${field}.title`, { max: 24 }),
    description: requiredText(stage.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 4, max: 4, noun: "stages" }).map(validStage);
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options: renderOptions }) {
  const layout = layoutQuatrefoilRibbon(stages, measureText, renderOptions);
  return {
    body: React.createElement(QuatrefoilRibbonBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
