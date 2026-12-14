import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText,
  presentationInstruction, presentationText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BoomerangStarBody, layoutBoomerangStar } from "./cycle-boomerang-star-ring.jsx";

export const id = "cycle-boomerang-star-ring";

const HUB_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 36 },
};

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show a central hub surrounded by four to six recurring stages arranged as sculpted asymmetric boomerang wedges forming a rotational star ring.
Give hub a short title (1 to 24 characters) and an optional short description (1 to 36 characters).
Give stages four to six ordered entries clockwise starting from upper-right, each with a concise title (1 to 24 characters), a short description (1 to 68 characters), and an icon. ${NODE_ICON_INSTRUCTION}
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
      minItems: 4,
      maxItems: 6,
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
    description: requiredText(stage.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", HUB_FIELDS);
  const hubTitle = requiredText(value.hub.title, "hub.title", { max: 24 });
  const hubDescription = optionalText(value.hub.description, "hub.description", { max: 36 });
  const stages = requireList(value.stages, "stages", { min: 4, max: 6, noun: "stages" }).map(validStage);
  return {
    ...presentationText(value),
    hub: { title: hubTitle, ...(hubDescription !== undefined ? { description: hubDescription } : {}) },
    stages,
  };
}

export function render({ title, subtext, hub, stages }, { measureText, options: renderOptions }) {
  const layout = layoutBoomerangStar({ hub, stages }, measureText, renderOptions);
  return {
    body: React.createElement(BoomerangStarBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
