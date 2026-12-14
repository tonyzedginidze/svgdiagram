import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TieredCylinderArchBody, layoutTieredCylinderArch } from "./pyramid-tiered-cylinder-arch.jsx";

export const id = "pyramid-tiered-cylinder-arch";

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show three or five ordered stages arranged as a symmetric arch of overlapping 3D cylindrical discs rising from the outer base tiers to an elevated central apex stage.
Supply an odd number of stages (3 or 5) in left-to-right order so the middle stage sits at the apex.
Give each stage a concise title (1 to 26 characters), a short description (1 to 68 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the progression")}`;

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
  return {
    title: requiredText(stage.title, `${field}.title`, { max: 26 }),
    description: requiredText(stage.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 3, max: 5, noun: "stages" }).map(validStage);
  if (stages.length % 2 === 0) {
    throw new TypeError(`stages must have an odd count (3 or 5) for a symmetric arch, got ${stages.length}`);
  }
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options: renderOptions }) {
  const layout = layoutTieredCylinderArch(stages, measureText, renderOptions);
  return {
    body: React.createElement(TieredCylinderArchBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
