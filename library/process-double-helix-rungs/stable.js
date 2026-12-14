import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { DoubleHelixBody, layoutDoubleHelix } from "./process-double-helix-rungs.jsx";

export const id = "process-double-helix-rungs";

// Each half turn of the helix holds two rungs, and both ends finish where the ribbons turn edge-on, so the step count
// is even.
const LIMITS = Object.freeze({ steps: { min: 4, max: 8 }, side: 20, title: 26, description: 84 });

export const systemInstruction = `Show ${LIMITS.steps.min}, 6 or ${LIMITS.steps.max} ordered steps that two sides deliver together as a double helix: two named ribbon strands twisting around each other, with one rung between them per step, from top to bottom. Use for joint programs of business and technology, people and process, plan and execution, sales and product, or any two parties that own each step together.
Give leftLabel and rightLabel, the names of the two sides, 1 to ${LIMITS.side} characters each. Give an even number of steps (${LIMITS.steps.min}, 6 or ${LIMITS.steps.max}) in order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what both sides do or deliver in that step, and one icon id: a Tabler icon that fits (such as tabler:target-arrow, tabler:route, tabler:database, tabler:flask, tabler:school, tabler:rocket), or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal rungs show order only, never duration; never invent dates or numbers.
${presentationInstruction("that names the joint program")}`;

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
    leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    steps: { type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max, items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description", "icon"] } },
  },
  required: ["leftLabel", "rightLabel", "steps"],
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
  const leftLabel = requiredText(value.leftLabel, "leftLabel", { max: LIMITS.side });
  const rightLabel = requiredText(value.rightLabel, "rightLabel", { max: LIMITS.side });
  requireDistinctText([leftLabel, rightLabel], "side names");
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  if (steps.length % 2) throw new TypeError(`steps must be an even count (${LIMITS.steps.min}, 6 or ${LIMITS.steps.max}), got ${steps.length}`);
  requireDistinctText(steps.map((step) => step.title), "step titles");
  return { ...presentationText(value), leftLabel, rightLabel, steps };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutDoubleHelix(parameters, measureText, options);
  return { body: React.createElement(DoubleHelixBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
