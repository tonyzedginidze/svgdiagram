import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { WrappedBandSplitBody, layoutWrappedBandSplit } from "./process-band-wrapped-stage-rings-split-outputs.jsx";

export const id = "process-band-wrapped-stage-rings-split-outputs";

// Every output keeps at least 1 / minShareDivisor of the total, so its ribbon stays a readable band.
const LIMITS = Object.freeze({
  stages: { min: 2, max: 5 }, outputs: { min: 2, max: 5 }, title: 22, description: 48, label: 22, sourceLabel: 24, unit: 12, minShareDivisor: 20,
});

export const systemInstruction = `Show one whole passing through ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages and then dividing into ${LIMITS.outputs.min} to ${LIMITS.outputs.max} outputs: one thick band as wide as the total runs through a solid ring per stage, then splits into output ribbons exactly as wide as each output's share. Use for sales lead handoffs, data pipelines splitting records, production batches sorted into grades, or budgets passing approvals into allocations.
sourceLabel (1 to ${LIMITS.sourceLabel} characters) names what enters, and total is its supplied amount, greater than 0. unit (optional, up to ${LIMITS.unit} characters) is the unit of every amount, such as leads, records or $M.
Give the stages in order, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what happens there.
Give the outputs in the order to draw from top to bottom, each with a label of 1 to ${LIMITS.label} characters and its supplied value, greater than 0 and at least a twentieth of the total. The values add up exactly to total. Take total and every value from the request; never invent, estimate or round amounts. Shares are calculated by the drawing.
${presentationInstruction("that names the whole and where it ends up")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const outputProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sourceLabel: { type: "string", minLength: 1, maxLength: LIMITS.sourceLabel },
    total: { type: "number", exclusiveMinimum: 0 },
    unit: { type: "string", maxLength: LIMITS.unit },
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] },
    },
    outputs: {
      type: "array", minItems: LIMITS.outputs.min, maxItems: LIMITS.outputs.max,
      items: { type: "object", additionalProperties: false, properties: outputProperties, required: ["label", "value"] },
    },
  },
  required: ["sourceLabel", "total", "stages", "outputs"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function positiveAmount(value, path) {
  const amount = requiredNumber(value, path, { min: 0 });
  if (amount === 0) throw new TypeError(`${path} must be greater than 0`);
  return amount;
}

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

function validOutput(output, index) {
  const path = `outputs[${index}]`;
  requireObject(output, path);
  requireKnownFields(output, path, outputProperties);
  return { label: requiredText(output.label, `${path}.label`, { max: LIMITS.label }), value: positiveAmount(output.value, `${path}.value`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const total = positiveAmount(value.total, "total");
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  const outputs = requireList(value.outputs, "outputs", { ...LIMITS.outputs, noun: "outputs" }).map(validOutput);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  requireDistinctText(outputs.map((output) => output.label), "output labels");
  if (!equalAmountSums(outputs.map((output) => output.value), [total])) throw new TypeError("outputs' values must add up exactly to total");
  outputs.forEach((output, index) => {
    if (output.value * LIMITS.minShareDivisor < total) throw new TypeError(`outputs[${index}].value must be at least 1/${LIMITS.minShareDivisor} of total`);
  });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    sourceLabel: requiredText(value.sourceLabel, "sourceLabel", { max: LIMITS.sourceLabel }),
    total,
    ...(unit !== undefined && { unit }),
    stages,
    outputs,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWrappedBandSplit(parameters, measureText, options, localize);
  return { body: React.createElement(WrappedBandSplitBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
