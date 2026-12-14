import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { WindingRoadBody, layoutWindingRoad } from "./process-winding-road.jsx";

export const id = "process-winding-road";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show a sequence of ${LIMITS.steps.min} to ${LIMITS.steps.max} steps as a broad road winding in U-turns from a start to an arrow, each turn one step with its icon, alternately above and below, with the step's title and description beside it. Use for project phases, onboarding journeys, go-to-market plans, implementation roadmaps or any ordered path to a goal.
Give the steps in order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is delivered in that step, and one icon id: a Tabler icon that fits (such as tabler:bulb, tabler:clipboard-list, tabler:settings, tabler:chart-bar, tabler:rocket, tabler:flag), or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal turns show order only, never duration; never invent dates or numbers.
${presentationInstruction("that names the path and its goal")}`;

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
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description", "icon"] } },
  },
  required: ["steps"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStep(step, index) {
  const path = `steps[${index}]`;
  requireKnownFields(step, path, stepProperties);
  return {
    title: requiredText(step.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(step.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutWindingRoad(parameters, measureText, options);
  return { body: React.createElement(WindingRoadBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
