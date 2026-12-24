import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CapacityPipeBody, layoutCapacityPipe } from "./process-capacity-pipe-constraint-core.jsx";

export const id = "process-capacity-pipe-constraint-core";

const LIMITS = Object.freeze({ stages: [4, 6], title: 24, unit: 20, capacity: 1_000_000_000, spread: 8 });

export const systemInstruction = `Show a line of stages as one continuous pipe whose diameter at each stage is that stage's capacity, so the narrowest stage, the constraint that sets the whole line's throughput, stands out and the unused capacity of every wider stage is visible around a core stream as wide as the constraint. It suits order fulfilment, a manufacturing line, a hiring pipeline, a data pipeline, a support queue, or a release process. Give four to six stages in process order. Each stage has a distinct title of 1–${LIMITS.title} characters and a capacity: a whole number from 1 to ${LIMITS.capacity}, the most the stage can handle in one common period and unit. The largest capacity may be at most ${LIMITS.spread} times the smallest. The diagram derives the constraint, the throughput and each stage's unused capacity, so never add them yourself. Give unit (up to ${LIMITS.unit} characters, such as orders per week or tickets per day) only when the request states it; otherwise omit it. Never invent capacities: every number comes from the request. ${presentationInstruction("that names the line and its constraint")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          capacity: { type: "integer", minimum: 1, maximum: LIMITS.capacity },
        },
        required: ["title", "capacity"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
    capacity: requiredNumber(stage.capacity, `${field}.capacity`, { min: 1, max: LIMITS.capacity, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  const stages = value.stages.map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "Stage titles");
  const capacities = stages.map((stage) => stage.capacity);
  if (Math.max(...capacities) > Math.min(...capacities) * LIMITS.spread) {
    throw new TypeError(`The largest stage capacity may be at most ${LIMITS.spread} times the smallest: the pipe cannot draw a wider spread to scale`);
  }
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), stages };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCapacityPipe(parameters, measureText, localize);
  return {
    body: React.createElement(CapacityPipeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
