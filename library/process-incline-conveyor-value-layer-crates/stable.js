import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { InclineConveyorBody, layoutInclineConveyor, runningTotals } from "./process-incline-conveyor-value-layer-crates.jsx";

export const id = "process-incline-conveyor-value-layer-crates";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, name: 22, prefix: 3, suffix: 12 });

export const systemInstruction =
  "Show an amount built up step by step through an ordered process as a conveyor belt climbing to the right: each stage has a position on the belt where one layer per positive contribution so far shows the running total. A zero contribution adds no layer. The position stays empty until the first positive contribution. " +
  "It suits a product's cost or price build-up, the landed cost of an import, the cost to serve an order, or value added along a supply chain. " +
  `Give ${LIMITS.stages.min}–${LIMITS.stages.max} stages in the process's order, each with a distinct name of 1–${LIMITS.name} characters and a value, the amount of zero or more that the stage adds, in one common unit. ` +
  "The diagram derives every running total and the final total, so never add them yourself, and never add a stage to make the total match. Never invent values: every number comes from the request. " +
  `Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. ` +
  presentationInstruction("that names what is being built up and its final amount");

const stageProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "number", minimum: 0, description: "The supplied amount this stage adds, in the common unit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["name", "value"] },
    },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["stages"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    return { name: requiredText(stage.name, `${field}.name`, { max: LIMITS.name }), value: requiredNumber(stage.value, `${field}.value`, { min: 0 }) };
  });
  requireDistinctText(stages.map((stage) => stage.name), "Stage names");
  runningTotals(stages).forEach((total, index) => requiredNumber(total, `running total after stages[${index}]`, { min: 0 }));
  if (!(runningTotals(stages).at(-1) > 0)) throw new TypeError("The stages must add up to a positive total");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), stages, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInclineConveyor(parameters, measureText, options, localize);
  return { body: React.createElement(InclineConveyorBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
