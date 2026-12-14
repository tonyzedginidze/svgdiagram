import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { HeroThresholdRingBody, layoutHeroThresholdRing } from "./story-arc-heros-journey-threshold-ring.jsx";

export const id = "story-arc-heros-journey-threshold-ring";

const LIMITS = Object.freeze({
  center: 24,
  phases: 2,
  phaseLabel: 22,
  stages: [6, 12],
  label: 24,
  description: 58,
});

const phaseProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.phaseLabel },
};

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Draw a circular story arc (such as the Hero's Journey or Story Circle) split horizontally across a threshold horizon into two worlds: the upper world and the lower world, with clockwise stages around the ring and outer callouts.
Give center, the short name of the journey at the middle of the ring, in 1–${LIMITS.center} characters. Give exactly ${LIMITS.phases} phases: the first naming the upper world (such as Ordinary world or Known world) and the second naming the lower world (such as Special world or Unknown world), each in 1–${LIMITS.phaseLabel} characters. Give ${LIMITS.stages[0]} to ${LIMITS.stages[1]} stages (an even count works best) in clockwise narrative order starting at 12 o'clock, each with a distinct label of 1–${LIMITS.label} characters and a concise description of 1–${LIMITS.description} characters. Never invent numbers or dates. ${presentationInstruction("that names the narrative journey")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    phases: {
      type: "array",
      minItems: LIMITS.phases,
      maxItems: LIMITS.phases,
      items: {
        type: "object",
        additionalProperties: false,
        properties: phaseProperties,
        required: ["label"],
      },
    },
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["label", "description"],
      },
    },
  },
  required: ["center", "phases", "stages"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  const phases = requireList(value.phases, "phases", { min: LIMITS.phases, max: LIMITS.phases, noun: "worlds" }).map((phase, index) => {
    requireKnownFields(phase, `phases[${index}]`, phaseProperties);
    return { label: requiredText(phase.label, `phases[${index}].label`, { max: LIMITS.phaseLabel }) };
  });
  requireDistinctText(phases.map((p) => p.label), "world labels");
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "journey stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageProperties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(stages.map((s) => s.label), "stage labels");
  return { ...presentationText(value), center, phases, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHeroThresholdRing(parameters, measureText, options);
  return {
    body: React.createElement(HeroThresholdRingBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
