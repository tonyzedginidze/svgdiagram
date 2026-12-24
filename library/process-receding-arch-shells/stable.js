import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { ArchPathBody, DURATION_RATIO, layoutArchPath } from "./process-receding-arch-shells.jsx";

export const id = "process-receding-arch-shells";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, description: 72, goal: 32, unit: 12 });

export const systemInstruction =
  `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} sequential stages as numbered arches standing one behind another along a path that ends in an arrow, listed from the first stage to the last. ` +
  "Suits rollouts, programme phases, adoption journeys, migrations and any staged path toward one goal. " +
  `Each stage has a title up to ${LIMITS.title} characters naming the stage and a description up to ${LIMITS.description} characters saying specifically what happens or is delivered in it. ` +
  `Give a goal up to ${LIMITS.goal} characters only if the request names the destination. ` +
  `Give timing only if the request supplies a positive duration for every stage in one common unit. Give timing.unit (up to ${LIMITS.unit} characters, plural, such as weeks or sprints) and timing.durations in the same order as stages, one number per stage. Omit timing entirely when durations are missing or incomplete. Never invent durations or units. ` +
  `The longest duration may be at most ${DURATION_RATIO} times the shortest, since each arch's depth along the path is drawn to scale. ` +
  presentationInstruction("that names the staged path");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const timingProperties = {
  unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
  durations: {
    type: "array",
    minItems: LIMITS.stages.min,
    maxItems: LIMITS.stages.max,
    description: "One supplied elapsed time per stage in the same order as stages.",
    items: { type: "number", exclusiveMinimum: 0 },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    timing: { type: "object", additionalProperties: false, properties: timingProperties, required: ["unit", "durations"] },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] },
    },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

function validTiming(timing, stageCount) {
  requireKnownFields(timing, "timing", timingProperties);
  const unit = requiredText(timing.unit, "timing.unit", { max: LIMITS.unit });
  const durations = requireList(timing.durations, "timing.durations", { min: stageCount, max: stageCount, noun: "durations" })
    .map((value, index) => requiredNumber(value, `timing.durations[${index}]`, { min: Number.MIN_VALUE }));
  if (Math.max(...durations) / Math.min(...durations) > DURATION_RATIO) {
    throw new TypeError(`The longest stage duration may be at most ${DURATION_RATIO} times the shortest, so every arch depth stays readable on one scale`);
  }
  return { unit, durations };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const timing = value.timing === undefined ? undefined : validTiming(value.timing, stages.length);
  const goal = optionalText(value.goal, "goal", { max: LIMITS.goal });
  return { ...presentationText(value), ...(goal !== undefined && { goal }), ...(timing && { timing }), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutArchPath(parameters, measureText, options, localize);
  return {
    body: React.createElement(ArchPathBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
