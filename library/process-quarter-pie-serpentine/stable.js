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
import { QuarterPieSerpentineBody, layoutQuarterPieSerpentine } from "./process-quarter-pie-serpentine.jsx";

export const id = "process-quarter-pie-serpentine";

const LIMITS = Object.freeze({
  steps: 8,
  stepLabel: 18,
  bayTitle: 24,
  bayDescription: 110,
});

export const systemInstruction = `Show an eight-step sequential process as a serpentine wave of four alternating upper and lower semicircular arches split into 90-degree quarter-pie sectors around four horizontally aligned numbered hub joints (01–04), with a starting context block nested in the lower-left bay and a final outcome block nested in the upper-right bay. It suits go-to-market cycles, product delivery lifecycles, onboarding workflows, and four-phase paired operational playbooks.
subject holds the lower-left starting context with title (up to ${LIMITS.bayTitle} characters) and description (up to ${LIMITS.bayDescription} characters). outcome holds the upper-right final result with title (up to ${LIMITS.bayTitle} characters) and description (up to ${LIMITS.bayDescription} characters). steps holds exactly ${LIMITS.steps} ordered steps from left to right (paired two per hub: 1–2 above hub 01, 3–4 below hub 02, 5–6 above hub 03, 7–8 below hub 04). Each step has label (short 1–2 word label fitting inside a quarter-pie sector, up to ${LIMITS.stepLabel} characters) and icon (a fitting Tabler icon such as tabler:search, tabler:target, tabler:cpu, tabler:shield-check, tabler:rocket, tabler:users, tabler:chart-bar, or tabler:trending-up). Hub numbers (01–04) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the serpentine process")}`;

const baySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.bayTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.bayDescription },
  },
  required: ["title", "description"],
};

const stepSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.stepLabel },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: baySchema,
    outcome: baySchema,
    steps: {
      type: "array",
      minItems: LIMITS.steps,
      maxItems: LIMITS.steps,
      items: stepSchema,
    },
  },
  required: ["subject", "outcome", "steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validateBay(raw, field) {
  requireObject(raw, field);
  requireKnownFields(raw, field, baySchema.properties);
  return {
    title: requiredText(raw.title, `${field}.title`, { max: LIMITS.bayTitle }),
    description: requiredText(raw.description, `${field}.description`, { max: LIMITS.bayDescription }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const subject = validateBay(value.subject, "subject");
  const outcome = validateBay(value.outcome, "outcome");
  const rawSteps = requireList(value.steps, "steps", {
    min: LIMITS.steps,
    max: LIMITS.steps,
    noun: "serpentine process steps",
  });
  const steps = rawSteps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    return {
      label: requiredText(step.label, `${field}.label`, { max: LIMITS.stepLabel }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  requireDistinctText(steps.map((step) => step.label), "steps.label");
  return {
    ...presentationText(value),
    subject,
    outcome,
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutQuarterPieSerpentine(parameters, measureText, renderOptions);
  return {
    body: React.createElement(QuarterPieSerpentineBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
