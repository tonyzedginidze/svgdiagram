import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { RatchetBody, layoutRatchet } from "./chart-ratchet-locked-gains.jsx";

export const id = "chart-ratchet-locked-gains";

// minSharePercent is the smallest gain, as a percentage of the target, that still cuts a tooth the pawl can seat in.
const LIMITS = Object.freeze({
  observations: { min: 3, max: 8 }, label: 12, valueLabel: 22, targetLabel: 20, remainingLabel: 20, prefix: 3, suffix: 8, value: 1e12, minSharePercent: 3,
});

export const systemInstruction = `Show gains that are locked in and cannot slip back as a ratchet wheel held by a pawl: ${LIMITS.observations.min} to ${LIMITS.observations.max} periods each cut one sawtooth into the wheel, the tooth's arc proportional to that period's gain, so the teeth add up around the wheel toward a supplied target that is the full turn; the pawl sits against the latest tooth, and the uncut rim is what is still left to reach the target. Use for cumulative cost savings secured each quarter, recurring revenue added per period, emission reductions locked in by program phase, price increases realized per renewal cycle, or headcount savings made permanent.
Give the observations in time order, oldest first and latest last, each with a label of 1 to ${LIMITS.label} characters naming its period (such as Q1 2025 or Mar) and a value: the gain locked in during that period alone, greater than 0 and at least ${LIMITS.minSharePercent}% of the target. Give target, the total the gains count toward, at least the sum of every value, and targetLabel (1 to ${LIMITS.targetLabel} characters) naming it, such as Program target. valueLabel (1 to ${LIMITS.valueLabel} characters) names what the gains are, such as Savings locked in. remainingLabel (1 to ${LIMITS.remainingLabel} characters) names the part of the target not yet reached, such as Still to lock. prefix (at most ${LIMITS.prefix} characters, such as $) and suffix (at most ${LIMITS.suffix} characters, such as M or tCO2e) are optional and shared by every value. Take every gain, the target and the periods from the request; never invent or estimate a number.
${presentationInstruction("that names the gains being locked in")}`;

const observationProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    observations: {
      type: "array", minItems: LIMITS.observations.min, maxItems: LIMITS.observations.max, description: "Gain locked in during each period, oldest first.",
      items: { type: "object", additionalProperties: false, properties: observationProperties, required: ["label", "value"] },
    },
    target: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "The total the gains count toward, drawn as one full turn of the wheel; at least the sum of every value." },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["observations", "target", "targetLabel", "valueLabel", "remainingLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validObservation(observation, index) {
  const path = `observations[${index}]`;
  requireObject(observation, path);
  requireKnownFields(observation, path, observationProperties);
  const value = requiredNumber(observation.value, `${path}.value`, { min: 0, max: LIMITS.value });
  if (!(value > 0)) throw new TypeError(`${path}.value must be greater than 0: each period locks in a gain`);
  return { label: requiredText(observation.label, `${path}.label`, { max: LIMITS.label }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const observations = requireList(value.observations, "observations", { ...LIMITS.observations, noun: "observations" }).map(validObservation);
  requireDistinctText(observations.map((observation) => observation.label), "observation labels");
  const target = requiredNumber(value.target, "target", { min: 0, max: LIMITS.value });
  if (!(target > 0)) throw new TypeError("target must be greater than 0");
  const total = sumAmounts(observations.map((observation) => observation.value));
  if (total > target) throw new TypeError(`target must be at least the sum of every gain (${total}): the teeth cannot run past one full turn`);
  observations.forEach((observation, index) => {
    if (observation.value * 100 < target * LIMITS.minSharePercent) throw new TypeError(`observations[${index}].value must be at least ${LIMITS.minSharePercent}% of the target to cut a tooth`);
  });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    observations,
    target,
    targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }),
    ...(prefix && { prefix }),
    ...(suffix && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRatchet(parameters, measureText, options, localize);
  return { body: React.createElement(RatchetBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
