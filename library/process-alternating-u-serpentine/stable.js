import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { AlternatingUProcessBody, layoutAlternatingUProcess } from "./process-alternating-u-serpentine.jsx";

export const id = "process-alternating-u-serpentine";

const LIMITS = Object.freeze({
  steps: [4, 6],
  title: 22,
  description: 108,
});

export const systemInstruction = `Show an ordered multi-step workflow as alternating U-shaped ribbon cradles along one horizontal reading band, joined at shared vertical legs by directional chevrons with numbered clasps and outer icon badges. It suits product launch workflows, software delivery pipelines, consulting engagements, customer onboarding, and research methodologies. steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} sequential steps in execution order from left to right. Each step has title (up to ${LIMITS.title} characters), description (a specific explanation of what happens in that stage, up to ${LIMITS.description} characters), and icon (a Tabler icon such as tabler:bulb, tabler:search, tabler:checklist, tabler:settings, tabler:users, or tabler:rocket, or a thesvg-color logo). Step numbers (01, 02, ...) are derived automatically from the list order; do not prefix titles with numbers. ${presentationInstruction("that names the workflow or process")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stepSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: { type: "array", items: stepSchema, minItems: LIMITS.steps[0], maxItems: LIMITS.steps[1] },
  },
  required: ["steps"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.steps, "steps", { min: LIMITS.steps[0], max: LIMITS.steps[1], noun: "steps" });
  const steps = v.steps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    return {
      title: requiredText(step.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  requireDistinctText(steps.map((step) => step.title), "steps.title");
  return {
    ...presentationText(v),
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutAlternatingUProcess(parameters, measureText, renderOptions);
  return {
    body: React.createElement(AlternatingUProcessBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
