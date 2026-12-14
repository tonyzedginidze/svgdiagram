import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RolledPaperAscentBody, layoutRolledPaperAscent } from "./steps-rolled-paper-ascent-arrow.jsx";

export const id = "steps-rolled-paper-ascent-arrow";

const LIMITS = Object.freeze({
  steps: { min: 3, max: 6 },
  title: 26,
  description: 72,
  outcomeTitle: 26,
  outcomeDescription: 72,
});

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const outcomeProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.outcomeTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.outcomeDescription },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered steps climbing toward one outcome as a single paper strip that steps up to the right: each step is a numbered panel whose edge rolls over a rounded curl onto the next, higher panel, and the last panel ends in an arrowhead holding the outcome. Use for product launches, paths to a sales target, learning programmes, career ladders, transformation plans or any progression that builds toward a result.
Give the steps in order from the first to the last, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens in that step, using the request's facts and your own knowledge, and an icon: a Tabler icon that fits (such as tabler:search, tabler:tool, tabler:users, tabler:building-factory-2, tabler:school or tabler:rocket) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Step numbers are drawn from the order; never put them in titles. outcome holds the result the steps lead to: a title of 1 to ${LIMITS.outcomeTitle} characters, a description of 1 to ${LIMITS.outcomeDescription} characters and an icon chosen the same way. Never invent figures or dates the request does not give.
${presentationInstruction("that names the progression or its outcome")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description", "icon"] },
    },
    outcome: { type: "object", additionalProperties: false, properties: outcomeProperties, required: ["title", "description", "icon"] },
  },
  required: ["steps", "outcome"],
};

export const options = {
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  return {
    title: requiredText(step.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
}

function validOutcome(outcome) {
  requireObject(outcome, "outcome");
  requireKnownFields(outcome, "outcome", outcomeProperties);
  return {
    title: requiredText(outcome.title, "outcome.title", { max: LIMITS.outcomeTitle }),
    description: requiredText(outcome.description, "outcome.description", { max: LIMITS.outcomeDescription }),
    icon: requiredIcon(outcome.icon, "outcome.icon"),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps, outcome: validOutcome(value.outcome) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRolledPaperAscent(parameters, measureText, options);
  return {
    body: React.createElement(RolledPaperAscentBody, { layout, steps: parameters.steps, outcome: parameters.outcome, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
