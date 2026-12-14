import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LeafBladeBody, layoutLeafBlade } from "./process-leaf-blade-segments.jsx";

export const id = "process-leaf-blade-segments";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages as the segments of one leaf blade, sliced across its midrib from the stem to the tip: each segment holds the stage's number and icon, with a leader to its title and description, alternately above and below the leaf. Use for sustainability or ESG pillars in rollout order, maturity stages, organic growth phases, development steps or lifecycle stages.
Give the stages in order from the stem to the tip, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens or is achieved in that stage, and one icon id: a Tabler icon that fits (such as tabler:leaf, tabler:seedling, tabler:recycle, tabler:target, tabler:users, tabler:chart-bar) or the thesvg-color logo of a named product, taking its -light variant when it has one. Segments are equal and show order only; never invent numbers or dates.
${presentationInstruction("that names what grows through the stages")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "icon"] } },
  },
  required: ["stages"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLeafBlade(parameters, measureText, options);
  return { body: React.createElement(LeafBladeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
