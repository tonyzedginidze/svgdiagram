import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { DominoBody, layoutDominoes } from "./process-domino-chain-toppled-standing-steps.jsx";

export const id = "process-domino-chain-toppled-standing-steps";

const LIMITS = Object.freeze({ steps: [4, 8], label: 20, heading: 20 });

export const systemInstruction = `Show a strict chain of steps as a row of dominoes: completed steps lean against their successors, the last domino lies flat if all steps are complete, and every open step stands upright, so the point the chain has reached is seen at once. It suits a rollout that reaches teams one after another, an approval or handover chain, prerequisites in a learning path, or a cause-and-effect sequence that has partly played out. Give doneLabel and pendingLabel, each 1–${LIMITS.heading} characters, naming the two states in the request's terms, such as Done and To do. Give four to eight steps in the chain's order, each with a distinct label of 1–${LIMITS.label} characters and checked, true when the request says the step is done and false when it is still open. The chain falls in order: every done step comes before every open one, so never mark a step done after an open one. Never guess a state the request does not give. ${presentationInstruction("that names the chain and how far it has come")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    doneLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    pendingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    steps: {
      type: "array",
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, checked: { type: "boolean" } },
        required: ["label", "checked"],
      },
    },
  },
  required: ["doneLabel", "pendingLabel", "steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.steps, "steps", { min: LIMITS.steps[0], max: LIMITS.steps[1], noun: "steps" });
  const steps = value.steps.map((step, index) => {
    const field = `steps[${index}]`;
    requireObject(step, field);
    if (typeof step.checked !== "boolean") throw new TypeError(`${field}.checked must be true or false`);
    return { label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }), checked: step.checked };
  });
  requireDistinctText(steps.map((step) => step.label), "Step labels");
  const firstOpen = steps.findIndex((step) => !step.checked);
  const lateDone = firstOpen < 0 ? -1 : steps.findIndex((step, index) => index > firstOpen && step.checked);
  if (lateDone >= 0) throw new TypeError(`steps[${lateDone}].checked cannot be true after the open step steps[${firstOpen}]: a chain falls in order`);
  const doneLabel = requiredText(value.doneLabel, "doneLabel", { max: LIMITS.heading });
  const pendingLabel = requiredText(value.pendingLabel, "pendingLabel", { max: LIMITS.heading });
  requireDistinctText([doneLabel, pendingLabel], "doneLabel and pendingLabel");
  return { ...presentationText(value), doneLabel, pendingLabel, steps };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDominoes(parameters, measureText, localize);
  return {
    body: React.createElement(DominoBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
