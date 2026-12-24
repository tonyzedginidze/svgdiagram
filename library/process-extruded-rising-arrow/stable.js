import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ExtrudedRisingArrowBody, layoutExtrudedRisingArrow } from "./process-extruded-rising-arrow.jsx";

export const id = "process-extruded-rising-arrow";

const LIMITS = Object.freeze({ steps: { min: 3, max: 7 }, title: 24, description: 64 });

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} ordered steps as one thick extruded ribbon that dips into a curve and then climbs steeply into a large arrowhead, cut into one numbered piece per step, with each step's icon above its piece and its title and description below. Use for customer onboarding journeys, product launch plans, hiring pipelines, transformation programmes, sales cycles or any ordered process that builds toward an outcome.
Give the steps in order from first to last, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is delivered in that step, and one icon id: a Tabler icon that fits (such as tabler:signature, tabler:users, tabler:database-import, tabler:school, tabler:rocket, tabler:chart-line) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Equal pieces and the curve's dip and climb show order only, never duration, effort or growth; never invent dates or numbers.
${presentationInstruction("that names the process and its outcome")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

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
  },
  required: ["steps"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireObject(step, path);
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutExtrudedRisingArrow(parameters, measureText, options, localize);
  return {
    body: React.createElement(ExtrudedRisingArrowBody, { layout, options, icons: parameters.steps.map((step) => step.icon) }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
