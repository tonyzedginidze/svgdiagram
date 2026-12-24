import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RecoveryObjectivesBody, layoutRecoveryObjectives } from "./operations-recovery-objectives.jsx";

export const id = "operations-recovery-objectives";
const checkpointsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 20},
  time: { type: "number", minimum: -1000, maximum: 0, description: "The exact signed checkpoint time in hours from the incident. Keep all supplied decimal digits." },
};
const stepsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  time: { type: "number", minimum: 0.001, maximum: 1000, description: "The exact elapsed restoration time in hours. Keep all supplied decimal digits." },
  value: {"type": "number", "minimum": 0.01, "maximum": 100},
};
export const systemInstruction = `Compare recoverable backup age and service restoration time for a site, business system, or service incident. Give recoveryPointTarget and recoveryTimeTarget separately, each from 0.01 to 1,000 hours. Give two to eight checkpoints with distinct labels up to 20 characters and strictly increasing recoverable times from -1,000 to 0 hours relative to the incident. Give two to six restoration steps with distinct labels up to 22 characters, strictly increasing positive times from 0.001 to 1,000 hours, and strictly increasing service values from 0.01 to 100 percent ending at 100. The modeled interruption begins at zero service, and the earlier line shows the 100 percent reference. Checkpoint age is a data recovery gap in time, not a count of lost records. Use supplied times, targets, and restoration levels only. ${presentationInstruction("that names the system and incident")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    recoveryPointTarget: {"type": "number", "minimum": 0.01, "maximum": 1000},
    recoveryTimeTarget: {"type": "number", "minimum": 0.01, "maximum": 1000},
    checkpoints: { type: "array", minItems: 2, maxItems: 8, items: { type: "object", additionalProperties: false, properties: checkpointsFields, required: Object.keys(checkpointsFields) } },
    steps: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", additionalProperties: false, properties: stepsFields, required: Object.keys(stepsFields) } },
  },
  required: ["recoveryPointTarget", "recoveryTimeTarget", "checkpoints", "steps"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const recoveryPointTarget = requiredNumber(input.recoveryPointTarget, "recoveryPointTarget", { min: 0.01, max: 1000 });
  const recoveryTimeTarget = requiredNumber(input.recoveryTimeTarget, "recoveryTimeTarget", { min: 0.01, max: 1000 });
  const checkpoints = requireList(input.checkpoints, "checkpoints", { min: 2, max: 8, noun: "checkpoints" }).map((item, i) => {
    const field = `checkpoints[${i}]`;
    requireKnownFields(item, field, checkpointsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 20 }),
      time: requiredNumber(item.time, field + ".time", { min: -1000, max: 0 }),
    };
  });
  requireDistinctText(checkpoints.map(item => item.label), "checkpoint labels");
  const steps = requireList(input.steps, "steps", { min: 2, max: 6, noun: "steps" }).map((item, i) => {
    const field = `steps[${i}]`;
    requireKnownFields(item, field, stepsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
      time: requiredNumber(item.time, field + ".time", { min: 0.001, max: 1000 }),
      value: requiredNumber(item.value, field + ".value", { min: 0.01, max: 100 }),
    };
  });
  requireDistinctText(steps.map(item => item.label), "step labels");

  if (checkpoints.some((point, i) => i > 0 && point.time <= checkpoints[i - 1].time)) {
    throw new TypeError("Checkpoint times must be strictly increasing");
  }
  if (steps.some((step, i) => i > 0 && (step.time <= steps[i - 1].time || step.value <= steps[i - 1].value)) || steps.at(-1).value !== 100) {
    throw new TypeError("Restoration times and service percentages must increase to full service");
  }
  return { ...presentationText(input), recoveryPointTarget, recoveryTimeTarget, checkpoints, steps };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRecoveryObjectives(parameters, measureText, options, localize);
  return { body: React.createElement(RecoveryObjectivesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
