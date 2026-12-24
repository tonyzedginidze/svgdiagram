import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ArrowShaftRingsBody, layoutArrowShaftRings } from "./process-arrow-shaft-open-c-rings-scope.jsx";

export const id = "process-arrow-shaft-open-c-rings-scope";

// The smallest scope is at least 1 / minShareDivisor of the largest, so its ring still clears the shaft.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, description: 72, valueLabel: 28, unit: 12, minShareDivisor: 3 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages as thick open C-rings threaded at equal steps on one long solid arrow, each ring's diameter exactly proportional to its stage's supplied scope, for programme phases with their headcount in scope, rollout waves by sites or users, and onboarding stages by accounts.
Give valueLabel, 1 to ${LIMITS.valueLabel} characters naming what the scope counts in lowercase words (such as employees in scope), and optionally unit, 1 to ${LIMITS.unit} characters, written after every figure. Give the stages in order, each with a title of 1 to ${LIMITS.title} characters, its supplied scope as value (a positive number in that unit) and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that stage. The smallest value is at least a third of the largest. Never invent, round or convert values; equal spacing shows order only, never time.
${presentationInstruction("that names the programme or rollout")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  value: { type: "number", exclusiveMinimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", maxLength: LIMITS.unit },
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "value", "description"] },
    },
  },
  required: ["valueLabel", "stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const value = requiredNumber(stage.value, `${path}.value`, { min: 0 });
  if (!(value > 0)) throw new TypeError(`${path}.value must be greater than 0`);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    value,
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const values = stages.map((stage) => stage.value);
  if (Math.min(...values) * LIMITS.minShareDivisor < Math.max(...values)) {
    throw new TypeError(`The smallest stage value must be at least 1/${LIMITS.minShareDivisor} of the largest`);
  }
  return { ...presentationText(value), valueLabel, ...(unit !== undefined && { unit }), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutArrowShaftRings(parameters, measureText, options, localize);
  return { body: React.createElement(ArrowShaftRingsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
