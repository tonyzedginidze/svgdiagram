import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SpiralWallBody, layoutSpiralWall } from "./process-isometric-spiral-wall-rising-segments.jsx";

export const id = "process-isometric-spiral-wall-rising-segments";

// A segment shorter than minShare of the whole spiral, or a wall lower than minHeight of the tallest, is too small to
// draw and label cleanly.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 26, description: 72, valueLabel: 28, durationUnit: 14, unit: 8, minShare: 0.04, minHeight: 0.12 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} consecutive stages as segments of one thin standing wall winding outward along a spiral from a curled core: each segment's length along the spiral is its duration and its wall height is its value, with numbered titles, values, durations and descriptions beside the spiral. Use for stages that each last a known time and reach a measured level: maturity growth, compounding programs, expanding market reach, capability building, adoption waves.
Give valueLabel (1 to ${LIMITS.valueLabel} characters) naming what the wall height measures, such as Maturity score or Markets reached; optionally unit (1 to ${LIMITS.unit} characters) for the values, such as %; and durationUnit (1 to ${LIMITS.durationUnit} characters), the one unit every duration is in, such as months.
Give the stages from the first (the core) to the last (the outer end), each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that stage achieves, a positive duration and a positive value. Wall heights are drawn from zero on one scale; each stage's duration must be at least ${LIMITS.minShare * 100}% of the total and each value at least ${LIMITS.minHeight * 100}% of the largest. Durations and values come only from the request; never invent numbers.
${presentationInstruction("that names the progression")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  duration: { type: "number", exclusiveMinimum: 0 },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    durationUnit: { type: "string", minLength: 1, maxLength: LIMITS.durationUnit },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "duration", "value"] } },
  },
  required: ["valueLabel", "durationUnit", "stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  const duration = requiredNumber(stage.duration, `${path}.duration`, { min: 0 });
  const value = requiredNumber(stage.value, `${path}.value`, { min: 0 });
  if (!(duration > 0)) throw new TypeError(`${path}.duration must be positive`);
  if (!(value > 0)) throw new TypeError(`${path}.value must be positive`);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    duration, value,
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const total = stages.reduce((sum, stage) => sum + stage.duration, 0), tallest = Math.max(...stages.map((stage) => stage.value));
  stages.forEach((stage, index) => {
    if (stage.duration < total * LIMITS.minShare) throw new TypeError(`stages[${index}].duration is under ${LIMITS.minShare * 100}% of the total, too short a segment to draw`);
    if (stage.value < tallest * LIMITS.minHeight) throw new TypeError(`stages[${index}].value is under ${LIMITS.minHeight * 100}% of the largest value, too low a wall to draw`);
  });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(unit !== undefined && { unit }),
    durationUnit: requiredText(value.durationUnit, "durationUnit", { max: LIMITS.durationUnit }),
    stages,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSpiralWall(parameters, measureText, options, localize);
  return { body: React.createElement(SpiralWallBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
