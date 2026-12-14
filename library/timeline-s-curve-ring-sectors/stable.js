import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SCurveTimelineBody, layoutSCurveTimeline } from "./timeline-s-curve-ring-sectors.jsx";

export const id = "timeline-s-curve-ring-sectors";

const LIMITS = Object.freeze({ phases: 2, stepsPerPhase: { min: 2, max: 4 }, name: 16, title: 22, description: 64 });
const STEP_COUNT = Object.freeze({ min: LIMITS.phases * LIMITS.stepsPerPhase.min, max: LIMITS.phases * LIMITS.stepsPerPhase.max });

export const systemInstruction =
  `Show ${STEP_COUNT.min} to ${STEP_COUNT.max} ordered steps split into exactly two named phases as an S-shaped band: the first phase's steps curve around one hub and the second phase's steps curve the other way around a second hub, with each step numbered on its sector and its title and note beside it. ` +
  "Suits plans in two stages where the second picks up where the first ends: build then grow, plan then execute, discovery then delivery, pilot then rollout, onboarding then expansion. " +
  `Give phases, exactly two, in order: each with a name of 1 to ${LIMITS.name} characters, one or two words, and a Tabler icon that fits it (such as tabler:hammer, tabler:rocket, tabler:target or tabler:chart-line). ` +
  `Give steps in order, every step of the first phase before every step of the second, ${LIMITS.stepsPerPhase.min} to ${LIMITS.stepsPerPhase.max} steps per phase. ` +
  `Each step has group, the exact name of its phase; a title of 1 to ${LIMITS.title} characters, one to three words; and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step. ` +
  "Use the facts the request gives and your own knowledge to make the descriptions specific. Equal sectors show order only, never duration or effort; never invent numbers, percentages or dates. " +
  presentationInstruction("that names the plan");

const phaseProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const stepProperties = {
  group: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "The exact name of the phase this step belongs to." },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    phases: {
      type: "array",
      minItems: LIMITS.phases,
      maxItems: LIMITS.phases,
      items: { type: "object", additionalProperties: false, properties: phaseProperties, required: ["name", "icon"] },
    },
    steps: {
      type: "array",
      minItems: STEP_COUNT.min,
      maxItems: STEP_COUNT.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["group", "title", "description"] },
    },
  },
  required: ["phases", "steps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accents: { type: "colors", count: LIMITS.phases, label: "Phase accents", optional: true },
};

function validPhase(phase, index) {
  const path = `phases[${index}]`;
  requireObject(phase, path);
  requireKnownFields(phase, path, phaseProperties);
  return {
    name: requiredExactText(phase.name, `${path}.name`, { max: LIMITS.name }),
    icon: requiredIcon(phase.icon, `${path}.icon`),
  };
}

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    group: requiredExactText(step.group, `${path}.group`, { max: LIMITS.name }),
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const phases = requireList(value.phases, "phases", { min: LIMITS.phases, max: LIMITS.phases, noun: "phases" }).map(validPhase);
  requireDistinctText(phases.map((phase) => phase.name), "phase names");
  const steps = requireList(value.steps, "steps", { ...STEP_COUNT, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  steps.forEach((step, index) => {
    if (!phases.some((phase) => phase.name === step.group)) throw new TypeError(`steps[${index}].group must be the exact name of one of the phases`);
  });
  const firstOfSecond = steps.findIndex((step) => step.group === phases[1].name);
  if (firstOfSecond >= 0 && steps.slice(firstOfSecond).some((step) => step.group !== phases[1].name)) {
    throw new TypeError("steps must list every step of the first phase before every step of the second");
  }
  phases.forEach((phase) => {
    const count = steps.filter((step) => step.group === phase.name).length;
    if (count < LIMITS.stepsPerPhase.min || count > LIMITS.stepsPerPhase.max) {
      throw new TypeError(`Phase "${phase.name}" has ${count} steps; each phase needs ${LIMITS.stepsPerPhase.min} to ${LIMITS.stepsPerPhase.max}`);
    }
  });
  return { ...presentationText(value), phases, steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSCurveTimeline(parameters, measureText, options);
  return {
    body: React.createElement(SCurveTimelineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
