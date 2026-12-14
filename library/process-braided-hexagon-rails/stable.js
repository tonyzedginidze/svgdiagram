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
import { BraidedHexagonRailsBody, layoutBraidedHexagonRails } from "./process-braided-hexagon-rails.jsx";

export const id = "process-braided-hexagon-rails";

const LIMITS = Object.freeze({
  steps: [3, 6],
  label: 16,
  title: 24,
  description: 88,
});

export const systemInstruction = `Show a linear workflow of ${LIMITS.steps[0]}–${LIMITS.steps[1]} sequential steps framed by two continuous braided zigzag rails weaving over and under rounded hexagon step tiles, with alternating top and bottom callout cards. It suits product delivery pipelines, onboarding stages, implementation phases, and operational workflows. steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered steps from left to right, each with label (short 1–2 word phase keyword shown inside the hexagon tile, up to ${LIMITS.label} characters), title (callout card heading, up to ${LIMITS.title} characters), description (concise explanation in the callout card, up to ${LIMITS.description} characters), and icon (a Tabler icon such as tabler:search, tabler:sitemap, tabler:code, tabler:shield-check, or tabler:rocket). Step numerals (01, 02, ...) derive automatically; do not prefix labels or titles with numbers. Never invent metrics, percentages, or dates not in the request. ${presentationInstruction("that names the process")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stepSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["label", "title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      items: stepSchema,
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
    },
  },
  required: ["steps"],
  additionalProperties: false,
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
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
      label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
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

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutBraidedHexagonRails(parameters, measureText, renderOptions);
  return {
    body: React.createElement(BraidedHexagonRailsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
