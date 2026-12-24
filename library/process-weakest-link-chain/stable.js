import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText,
  requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { THINNEST_SHARE, WeakestLinkBody, layoutWeakestLink } from "./process-weakest-link-chain.jsx";

export const id = "process-weakest-link-chain";

const LIMITS = Object.freeze({ stages: { min: 3, max: 7 }, label: 22, valueLabel: 28, unit: 14, value: 1000000000 });
const stageFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "This stage's positive value in the shared unit; the link is drawn this thick on one scale." },
};

export const systemInstruction = `Show a sequence that is only as strong as its weakest stage, as a chain whose links are as thick as their values: the thinnest link stands out as the limit. Use it for capacity per stage, reliability per dependency, a quality score per handoff, or cover per shift. Give a valueLabel up to ${LIMITS.valueLabel} characters naming what the thickness measures, an optional unit up to ${LIMITS.unit} characters, and ${LIMITS.stages.min} to ${LIMITS.stages.max} stages in their order along the chain, each with a label up to ${LIMITS.label} characters and a positive value in that unit. Values come only from the request: never invent, rescale or round them. The smallest value is at least one eighth of the largest. Stage labels differ from each other. ${presentationInstruction("that names the sequence and what limits it")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", maxLength: LIMITS.unit },
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageFields, required: Object.keys(stageFields) },
    },
  },
  required: ["valueLabel", "stages"],
};

export const options = { accent: { type: "color", label: "Accent", optional: true }, typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const valueLabel = requiredText(input.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const unit = optionalUnit(input.unit, "unit", { max: LIMITS.unit });
  const stages = requireList(input.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageFields);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(stage.value, `${field}.value`, { min: Number.MIN_VALUE, max: LIMITS.value }),
    };
  });
  requireDistinctText(stages.map(({ label }) => label), "stage labels");
  const values = stages.map(({ value }) => value);
  if (Math.min(...values) / Math.max(...values) < THINNEST_SHARE) {
    throw new TypeError("The smallest stage value must be at least one eighth of the largest, or its link is too thin to draw to scale");
  }
  return { ...presentationText(input), valueLabel, ...(unit !== undefined && { unit }), stages };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutWeakestLink(parameters, measureText, chosen, localize);
  return { body: React.createElement(WeakestLinkBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
