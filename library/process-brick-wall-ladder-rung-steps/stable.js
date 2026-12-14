import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { BrickWallLadderBody, layoutBrickWallLadder } from "./process-brick-wall-ladder-rung-steps.jsx";

export const id = "process-brick-wall-ladder-rung-steps";

const LIMITS = Object.freeze({ blockers: { min: 3, max: 6 }, steps: { min: 3, max: 7 }, blockersLabel: 28, label: 32, title: 28, description: 80 });

export const systemInstruction = `Show a barrier as a solid brick wall with one course per blocker, and the way over it as a ladder leaning on the wall with one numbered rung per step, each step's title and description beside its rung and each blocker beside its course. Use for steps that get over a barrier made of several blockers: entering a regulated market, winning adoption of a new tool, getting a stalled project approved, closing a skills gap.
Give blockersLabel, 1 to ${LIMITS.blockersLabel} characters naming the barrier the blockers make up. Give ${LIMITS.blockers.min} to ${LIMITS.blockers.max} blockers from the base course up, each with a label of 1 to ${LIMITS.label} characters naming one specific obstacle. Give ${LIMITS.steps.min} to ${LIMITS.steps.max} steps from the bottom rung up, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that step does to get over the barrier. Courses and rungs count blockers and steps only, never size, effort or duration; never invent numbers or dates.
${presentationInstruction("that names the barrier being overcome")}`;

const blockerProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.label } };
const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    blockersLabel: { type: "string", minLength: 1, maxLength: LIMITS.blockersLabel },
    blockers: { type: "array", minItems: LIMITS.blockers.min, maxItems: LIMITS.blockers.max, items: { type: "object", additionalProperties: false, properties: blockerProperties, required: ["label"] } },
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description"] } },
  },
  required: ["blockersLabel", "blockers", "steps"],
};

export const options = {
  accent: { type: "color", label: "Wall accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validBlocker(blocker, index) {
  const path = `blockers[${index}]`;
  requireKnownFields(blocker, path, blockerProperties);
  return { label: requiredText(blocker.label, `${path}.label`, { max: LIMITS.label }) };
}

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return { title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const blockersLabel = requiredText(value.blockersLabel, "blockersLabel", { max: LIMITS.blockersLabel });
  const blockers = requireList(value.blockers, "blockers", { ...LIMITS.blockers, noun: "blockers" }).map(validBlocker);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(blockers.map((blocker) => blocker.label), "blocker labels");
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), blockersLabel, blockers, steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBrickWallLadder(parameters, measureText, options);
  return { body: React.createElement(BrickWallLadderBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
