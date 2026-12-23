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
import { ExtrudedPerspectiveChevronsBody, layoutExtrudedPerspectiveChevrons } from "./process-extruded-perspective-chevrons.jsx";

export const id = "process-extruded-perspective-chevrons";

const LIMITS = Object.freeze({
  steps: [3, 5],
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a sequential process of ${LIMITS.steps[0]}–${LIMITS.steps[1]} stages as thick 3D extruded perspective chevron slabs advancing left-to-right, flanked by balanced left and right numbered detail cards. It suits operational lifecycles, incident response workflows, product launch phases, onboarding flows, and progressive execution stages. steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered stages from first (left) to last (right), each with title (up to ${LIMITS.title} characters), description (concise explanation on the paired side card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn on the chevron's lit front face, such as tabler:radar-2, tabler:shield-check, tabler:search, or tabler:tool). Step numbers (01, 02, ...) derive automatically; do not prefix titles with numbers. Never invent numbers or percentages not in the request. ${presentationInstruction("that names the process")}`;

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
  requireList(v.steps, "steps", { min: LIMITS.steps[0], max: LIMITS.steps[1], noun: "process steps" });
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
  requireDistinctText(steps.map((s) => s.title), "steps.title");
  return {
    ...presentationText(v),
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label }) {
  const layout = layoutExtrudedPerspectiveChevrons(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(ExtrudedPerspectiveChevronsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
