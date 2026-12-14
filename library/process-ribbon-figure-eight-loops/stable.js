import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FigureEightLoopsBody, layoutFigureEightLoops } from "./process-ribbon-figure-eight-loops.jsx";

export const id = "process-ribbon-figure-eight-loops";

const LIMITS = Object.freeze({ steps: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show a sequence of ${LIMITS.steps.min} to ${LIMITS.steps.max} connected steps as one continuous ribbon running left to right and tying itself into one loop per step, the loops alternately above and below the line so neighbouring loops pair into figure-eights, each loop's eye holding the step's icon and its title and description beside it. Use for interlinked processes, connected phases, a tied-together plan, handovers between teams or any ordered chain where each step carries on from the last.
Give the steps in order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is delivered in that step, and one icon id: a Tabler icon that fits (such as tabler:search, tabler:users, tabler:tool, tabler:checklist, tabler:rocket, tabler:repeat), or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal loops show order only, never duration or effort; never invent dates or numbers.
${presentationInstruction("that names the connected process")}`;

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
  const layout = layoutFigureEightLoops(parameters, measureText, options);
  return { body: React.createElement(FigureEightLoopsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
