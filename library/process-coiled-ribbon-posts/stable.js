import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CoiledRibbonBody, layoutCoiledRibbon } from "./process-coiled-ribbon-posts.jsx";

export const id = "process-coiled-ribbon-posts";

// Durations set the turn spacing to scale, so the shortest must keep a readable share of the longest.
const LIMITS = Object.freeze({ steps: { min: 4, max: 6 }, title: 24, description: 72, durationUnit: 16, duration: { min: 0.001, max: 1e6 }, durationRatio: 2.5 });

export const systemInstruction =
  `Show a sequence of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as one ribbon coiled round a horizontal rod, one helix turn per step in order from left to right, each turn numbered on its front pass, with each step's title and description on the rod after its turn. ` +
  "Suits implementation and rollout phases, onboarding programs, manufacturing or fulfilment stages, project delivery methods, and sales or hiring processes, where each step builds on the one before. " +
  "Give the steps in the order they happen. " +
  `Each step has a title of 1 to ${LIMITS.title} characters, one to three words, and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step. ` +
  "Give a duration for every step or for none: only when the request states how long each step takes, as a positive number in one common unit, with durationUnit naming that unit exactly as written (such as weeks, days or months). " +
  `Durations space the turns to scale, so the longest may be at most ${LIMITS.durationRatio} times the shortest. Never invent durations, numbers or dates. ` +
  "Use the facts the request gives and your own knowledge to make the descriptions specific. " +
  presentationInstruction("that names the process");

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  duration: {
    type: "number",
    minimum: LIMITS.duration.min,
    maximum: LIMITS.duration.max,
    description: "How long the step takes in durationUnit, exactly as supplied, such as 3 for three weeks. Give it for every step or for none.",
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    durationUnit: { type: "string", maxLength: LIMITS.durationUnit, description: "The common unit of every step's duration, as written. Omit when no durations are given." },
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description"] },
    },
  },
  required: ["steps"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
    ...(step.duration !== undefined && { duration: requiredNumber(step.duration, `${path}.duration`, LIMITS.duration) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  requireAllOrNone(steps, "duration", "steps[].duration must be supplied for every step or for none");
  const timed = steps[0].duration !== undefined;
  const durationUnit = optionalUnit(value.durationUnit, "durationUnit", { max: LIMITS.durationUnit });
  if (timed && durationUnit === undefined) throw new TypeError("durationUnit must name the unit of the supplied step durations");
  if (!timed && durationUnit !== undefined) throw new TypeError("durationUnit needs a duration on every step");
  if (timed) {
    const durations = steps.map((step) => step.duration);
    if (Math.max(...durations) > Math.min(...durations) * LIMITS.durationRatio) {
      throw new TypeError(`The longest step duration may be at most ${LIMITS.durationRatio} times the shortest, so every turn stays readable at scale`);
    }
  }
  return { ...presentationText(value), ...(durationUnit !== undefined && { durationUnit }), steps };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCoiledRibbon(parameters, measureText, options, localize);
  return {
    body: React.createElement(CoiledRibbonBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
