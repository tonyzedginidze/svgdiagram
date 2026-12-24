import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { EngineBlockBody, STROKE, layoutEngineBlock } from "./chart-engine-block-piston-performance.jsx";

export const id = "chart-engine-block-piston-performance";

const LIMITS = Object.freeze({ bars: { min: 3, max: 8 }, label: 16, description: 32, valueLabel: 32, targetLabel: 16, referenceLabel: 16, keyLabel: 24 });

export const systemInstruction = `Show ${LIMITS.bars.min} to ${LIMITS.bars.max} units as the cylinders of a cutaway inline engine block, one bore per unit in the supplied order, each with a piston whose crown stands at the unit's performance as a percentage of its target on one shared 0–${STROKE.maximum}% scale; a target line at 100% and a misfire line at the supplied threshold are etched across every bore, units at or below the misfire line have an amber piston and an unlit spark plug, and the rest fire. Suits business units against plan, sales regions against quota, product lines against forecast and teams against their goals.
Give valueLabel of 1–${LIMITS.valueLabel} characters naming what the percentages measure, such as Revenue as % of plan, and targetLabel of 1–${LIMITS.targetLabel} characters naming the 100% target, such as Plan or Quota.
Give referenceLine, the supplied misfire threshold: value (more than 0 and less than 100, a percentage of target), label of 1–${LIMITS.referenceLabel} characters naming the line, such as Misfire line, belowLabel of 1–${LIMITS.keyLabel} characters saying what units at or below it mean, such as Misfiring, and aboveLabel of 1–${LIMITS.keyLabel} characters saying what units above it mean, such as Firing.
Give bars in the request's order, each with a distinct label of 1–${LIMITS.label} characters naming the unit, value as its performance in percent of target from 0 to ${STROKE.maximum} (where 100 means exactly on target and 92.5 means 92.5%), and description of 1–${LIMITS.description} characters, a short specific note on that unit. Never invent percentages, targets or the threshold: every number comes from the request.
${presentationInstruction("that names the units and what they are measured against")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0, maximum: STROKE.maximum },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const referenceProperties = {
  value: { type: "number", exclusiveMinimum: 0, exclusiveMaximum: 100 },
  label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel },
  belowLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  aboveLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    referenceLine: { type: "object", additionalProperties: false, properties: referenceProperties, required: ["value", "label", "belowLabel", "aboveLabel"] },
    bars: { type: "array", minItems: LIMITS.bars.min, maxItems: LIMITS.bars.max, items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "value", "description"] } },
  },
  required: ["valueLabel", "targetLabel", "referenceLine", "bars"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validReferenceLine(value) {
  requireObject(value, "referenceLine");
  requireKnownFields(value, "referenceLine", referenceProperties);
  const threshold = requiredNumber(value.value, "referenceLine.value", { min: 0, max: 100 });
  if (threshold === 0 || threshold === 100) throw new TypeError("referenceLine.value must be more than 0 and less than 100, a percentage of target below the 100% target line");
  return {
    value: threshold,
    label: requiredText(value.label, "referenceLine.label", { max: LIMITS.referenceLabel }),
    belowLabel: requiredText(value.belowLabel, "referenceLine.belowLabel", { max: LIMITS.keyLabel }),
    aboveLabel: requiredText(value.aboveLabel, "referenceLine.aboveLabel", { max: LIMITS.keyLabel }),
  };
}

function validBar(bar, index) {
  const path = `bars[${index}]`;
  requireObject(bar, path);
  requireKnownFields(bar, path, barProperties);
  return {
    label: requiredText(bar.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(bar.value, `${path}.value`, { min: 0, max: STROKE.maximum }),
    description: requiredText(bar.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel }),
    referenceLine: validReferenceLine(value.referenceLine),
    bars,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutEngineBlock(parameters, measureText, options, localize);
  return { body: React.createElement(EngineBlockBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
