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
import { TriangularPrismStepsBody, layoutTriangularPrismSteps } from "./process-triangular-prism-steps.jsx";

export const id = "process-triangular-prism-steps";

const LIMITS = Object.freeze({
  steps: [3, 5],
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a ${LIMITS.steps[0]}–${LIMITS.steps[1]} stage process as an ascending diagonal staircase of 3D triangular prisms stepping upward-left in depth, with step numbers (01, 02, ...) on each prism's shaded left bevel, icons on each lit front triangle, and linked detail cards flanking the staircase. It suits product launches, implementation phases, delivery lifecycles, and progressive workflows. steps holds ${LIMITS.steps[0]}–${LIMITS.steps[1]} ordered stages from first (01, front-most) to final (top-left summit). Each step has title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn on the prism's front face, such as tabler:bulb, tabler:puzzle, tabler:users-group, or tabler:rocket). Do not prefix titles with step numbers. ${presentationInstruction("that names the multi-stage process")}`;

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
  requireDistinctText(steps.map((step) => step.title), "steps.title");
  return {
    ...presentationText(v),
    steps,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutTriangularPrismSteps(parameters, measureText, renderOptions);
  return {
    body: React.createElement(TriangularPrismStepsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
