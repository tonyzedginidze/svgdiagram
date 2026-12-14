import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText,
  presentationInstruction, presentationText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedWindmillBody, layoutFoldedWindmill } from "./cycle-folded-windmill-blades.jsx";

export const id = "cycle-folded-windmill-blades";

const HUB_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 28 },
  description: { type: "string", minLength: 1, maxLength: 42 },
};

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 64 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a central hub surrounded by five to eight recurring stages arranged as folded-paper windmill turbine blades wrapping clockwise around the hub.
Give hub a short title (1 to 28 characters) and an optional short description (1 to 42 characters).
Give stages five to eight ordered entries clockwise from 12 o'clock, each with a concise title (1 to 24 characters), a short description (1 to 64 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the cycle")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      additionalProperties: false,
      properties: HUB_FIELDS,
      required: ["title"],
    },
    stages: {
      type: "array",
      minItems: 5,
      maxItems: 8,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STAGE_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["hub", "stages"],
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
    description: requiredText(stage.description, `${field}.description`, { max: 64 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", HUB_FIELDS);
  const hubTitle = requiredText(value.hub.title, "hub.title", { max: 28 });
  const hubDescription = optionalText(value.hub.description, "hub.description", { max: 42 });
  const stages = requireList(value.stages, "stages", { min: 5, max: 8, noun: "stages" }).map(validStage);
  return {
    ...presentationText(value),
    hub: { title: hubTitle, ...(hubDescription !== undefined ? { description: hubDescription } : {}) },
    stages,
  };
}

export function render({ title, subtext, hub, stages }, { measureText, options: renderOptions }) {
  const layout = layoutFoldedWindmill({ hub, stages }, measureText, renderOptions);
  return {
    body: React.createElement(FoldedWindmillBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
