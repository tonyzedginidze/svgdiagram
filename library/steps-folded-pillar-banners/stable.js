import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedPillarBannersBody, layoutFoldedPillarBanners } from "./steps-folded-pillar-banners.jsx";

export const id = "steps-folded-pillar-banners";

const STEP_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show three to five ordered sequential steps as stepped vertical ribbon pillars rising from a shared baseline and folding sharply into perspective-sheared pentagon arrow banners extending to the right.
Give each step a concise title (1 to 26 characters), a short description (1 to 68 characters) that sits inside the folded banner, and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STEP_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireKnownFields(step, field, STEP_FIELDS);
  return {
    title: requiredText(step.title, `${field}.title`, { max: 26 }),
    description: requiredText(step.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { min: 3, max: 5, noun: "steps" }).map(validStep);
  return { ...presentationText(value), steps };
}

export function render({ title, subtext, steps }, { measureText, options: renderOptions }) {
  const layout = layoutFoldedPillarBanners(steps, measureText, renderOptions);
  return {
    body: React.createElement(FoldedPillarBannersBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
