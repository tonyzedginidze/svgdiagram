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
import {
  AccordionRibbonHexagonsBody,
  layoutAccordionRibbonHexagons,
} from "./process-accordion-ribbon-hexagons.jsx";

export const id = "process-accordion-ribbon-hexagons";

const LIMITS = Object.freeze({
  steps: [3, 6],
  label: 24,
  description: 92,
});

export const systemInstruction = `Show a horizontal sequential process of ${LIMITS.steps[0]}–${LIMITS.steps[1]} steps along a continuous 3D folded accordion ribbon, with slanted front panels carrying stage numerals and rounded-hexagon icon medallions, darker diagonal fold-back straps carrying directional chevrons, and alternating captions below odd steps and above even steps. It suits onboarding playbooks, product workflows, project lifecycles, and implementation stages.
steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered steps from left to right. Each step has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:target, tabler:bulb, tabler:database, tabler:activity, or tabler:trophy). Step numerals (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the process or workflow")}`;

const stepSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
      items: stepSchema,
    },
  },
  required: ["steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);

  const rawSteps = requireList(value.steps, "steps", {
    min: LIMITS.steps[0],
    max: LIMITS.steps[1],
    noun: "process steps",
  });
  const steps = rawSteps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepSchema.properties);
    return {
      label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(step.icon, `${field}.icon`),
    };
  });
  requireDistinctText(steps.map((s) => s.label), "steps.label");

  return {
    ...presentationText(value),
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutAccordionRibbonHexagons(parameters, measureText, renderOptions);
  return {
    body: React.createElement(AccordionRibbonHexagonsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
