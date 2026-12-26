import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  labelComparisonKey,
  optionalText,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { ArrowPlinthStepsBody, layoutArrowPlinthSteps } from "./process-arrow-plinth-step-slabs.jsx";

export const id = "process-arrow-plinth-step-slabs";

const LIMITS = Object.freeze({ minSteps: 3, maxSteps: 8, title: 40, group: 28 });

export const systemInstruction =
  `Show ${LIMITS.minSteps} to ${LIMITS.maxSteps} ordered steps standing upright in a left-to-right row across a single extruded horizontal arrow plinth. ` +
  "Suits organizational change models, rollout playbooks, onboarding flows, implementation stages and approval pipelines. " +
  `steps runs in order from first to last, preserving the supplied sequence. Each step has a title up to ${LIMITS.title} characters naming the step, a Tabler icon that fits it (such as tabler:flame, tabler:users-group, tabler:eye, tabler:trophy), and an optional group up to ${LIMITS.group} characters naming the phase it belongs to. ` +
  "Give group on every step or on none; steps in the same phase must be consecutive, and phase names must not repeat after another phase intervenes. " +
  "Steps are equal and schematic: they show sequence toward the outcome, not measured duration, effort or value; never invent scores, percentages or dates. " +
  presentationInstruction("that names the process or change model");

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  group: { type: "string", minLength: 1, maxLength: LIMITS.group },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.minSteps,
      maxItems: LIMITS.maxSteps,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stepProperties,
        required: ["title", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Step blocks", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { min: LIMITS.minSteps, max: LIMITS.maxSteps, noun: "steps" }).map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    requireKnownFields(step, field, stepProperties);
    const title = requiredText(step.title, `${field}.title`, { max: LIMITS.title });
    const icon = requiredIcon(step.icon, `${field}.icon`);
    const group = optionalText(step.group, `${field}.group`, { max: LIMITS.group });
    return group === undefined ? { title, icon } : { title, icon, group };
  });
  requireDistinctText(steps.map((step) => step.title), "step titles");
  requireAllOrNone(steps, "group", "Give every step a group, or leave group off all steps.");
  if (steps[0].group !== undefined) {
    const seen = new Set();
    let current;
    for (const step of steps) {
      const key = labelComparisonKey(step.group);
      if (key !== current) {
        if (seen.has(key)) throw new TypeError(`steps group ${JSON.stringify(step.group)} must stay contiguous`);
        seen.add(key);
        current = key;
      }
    }
  }
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options, theme }) {
  const layout = layoutArrowPlinthSteps(parameters, measureText, options);
  return {
    body: React.createElement(ArrowPlinthStepsBody, { layout, options, accent: options.accent ?? theme.colors.accent }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
