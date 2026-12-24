import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { PerspectiveTunnelBody, layoutPerspectiveTunnel } from "./roadmap-perspective-tunnel-phase-rings-exit.jsx";

export const id = "roadmap-perspective-tunnel-phase-rings-exit";

const LIMITS = Object.freeze({ phases: { min: 3, max: 6 }, title: 28, goal: 32, durationUnit: 12, duration: 1000, minShare: 0.06 });

export const systemInstruction = `Show ${LIMITS.phases.min} to ${LIMITS.phases.max} consecutive phases of a plan as rings lining a tunnel seen in perspective, each ring as deep as its duration, the rings already passed lit and those ahead dim, a marker on the floor at the elapsed time and the goal in the bright exit. Use for plans heading toward one goal where progress through time matters: a turnaround or restructuring, a platform migration, a recovery program, a product rebuild.
Give the goal (1 to ${LIMITS.goal} characters) the plan leads to, durationUnit (1 to ${LIMITS.durationUnit} characters), the one unit every duration is in, such as months or weeks, and elapsed, the whole number of that unit already passed since the plan started, from 0 to the total of the durations.
Give the phases in order, each with a title of 1 to ${LIMITS.title} characters and a whole-number duration from 1 to ${LIMITS.duration}; each duration must be at least ${LIMITS.minShare * 100}% of the total. Durations and elapsed time come only from the request; never invent numbers. Which phases are done and the share elapsed are derived, never supplied.
${presentationInstruction("that names the plan")}`;

const phaseProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  duration: { type: "integer", minimum: 1, maximum: LIMITS.duration },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    durationUnit: { type: "string", minLength: 1, maxLength: LIMITS.durationUnit },
    elapsed: { type: "integer", minimum: 0, maximum: LIMITS.duration * LIMITS.phases.max },
    phases: { type: "array", minItems: LIMITS.phases.min, maxItems: LIMITS.phases.max, items: { type: "object", additionalProperties: false, properties: phaseProperties, required: ["title", "duration"] } },
  },
  required: ["goal", "durationUnit", "elapsed", "phases"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validPhase(phase, index) {
  const path = `phases[${index}]`;
  requireKnownFields(phase, path, phaseProperties);
  return { title: requiredText(phase.title, `${path}.title`, { max: LIMITS.title }), duration: requiredNumber(phase.duration, `${path}.duration`, { min: 1, max: LIMITS.duration, integer: true }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const phases = requireList(value.phases, "phases", { ...LIMITS.phases, noun: "phases" }).map(validPhase);
  requireDistinctText(phases.map((phase) => phase.title), "phase titles");
  const total = sumAmounts(phases.map((phase) => phase.duration));
  phases.forEach((phase, index) => {
    if (phase.duration < total * LIMITS.minShare) throw new TypeError(`phases[${index}].duration must be at least ${LIMITS.minShare * 100}% of the total ${total}`);
  });
  return {
    ...presentationText(value),
    goal: requiredText(value.goal, "goal", { max: LIMITS.goal }),
    durationUnit: requiredText(value.durationUnit, "durationUnit", { max: LIMITS.durationUnit }),
    elapsed: requiredNumber(value.elapsed, "elapsed", { min: 0, max: total, integer: true }),
    phases,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPerspectiveTunnel(parameters, measureText, options, localize);
  return { body: React.createElement(PerspectiveTunnelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
