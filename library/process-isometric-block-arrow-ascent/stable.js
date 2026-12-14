import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { BlockArrowBody, layoutBlockArrow } from "./process-isometric-block-arrow-ascent.jsx";

export const id = "process-isometric-block-arrow-ascent";

const LIMITS = Object.freeze({ minStages: 3, maxStages: 6, title: 24, description: 72 });

export const systemInstruction =
  `Show ${LIMITS.minStages} to ${LIMITS.maxStages} ordered stages as one rising isometric arrow: each stage is a slab resting on the back of the one before it, and the final stage is the arrowhead, the goal the progression reaches. ` +
  "Suits maturity roadmaps, capability build-ups, launch phases, career or skill ladders and transformation programmes. " +
  `stages runs from the first stage to the goal, preserving the supplied order. Each stage has a title up to ${LIMITS.title} characters naming it, a description up to ${LIMITS.description} characters saying specifically what reaching it means, and a Tabler icon that fits it (such as tabler:database, tabler:users, tabler:rocket, tabler:target-arrow). ` +
  "Steps are equal and schematic: they show order toward the goal, not measured effort, time or value; never invent scores, percentages or dates. " +
  presentationInstruction("that names the progression");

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
    stages: {
      type: "array",
      minItems: LIMITS.minStages,
      maxItems: LIMITS.maxStages,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Stage blocks", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: LIMITS.minStages, max: LIMITS.maxStages, noun: "stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, theme }) {
  const layout = layoutBlockArrow(parameters, measureText, options);
  return {
    body: React.createElement(BlockArrowBody, { layout, accent: options.accent ?? theme.colors.accent }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
