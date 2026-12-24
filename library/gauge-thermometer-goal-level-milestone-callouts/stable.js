import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ThermometerBody, layoutThermometer, thermometerScale } from "./gauge-thermometer-goal-level-milestone-callouts.jsx";

export const id = "gauge-thermometer-goal-level-milestone-callouts";

const LIMITS = Object.freeze({ milestones: 4, label: 24, heading: 20, prefix: 3, suffix: 12 });

export const systemInstruction = `Show progress toward one goal as a thermometer: the column rises to the amount reached on a ticked scale, with the goal and any milestones marked at their own levels. It suits donations raised, signatures collected, sales against quota, sign-ups before a launch, or savings toward a purchase. Give optional prefix (1–${LIMITS.prefix} characters, the currency marker) and optional suffix (1–${LIMITS.suffix} characters, the unit or magnitude) only when the request states them. Give valueLabel (1–${LIMITS.heading} characters) naming the amount reached, such as Raised so far, and value, that amount, zero or more. Give targetLabel (1–${LIMITS.heading} characters) naming the goal and target, its amount above zero in the same unit; the value may pass the target. Give milestones only when the request states them: up to ${LIMITS.milestones}, each with a distinct label of 1–${LIMITS.label} characters and a value above zero and below the target, in rising order, far enough apart and below the target to draw distinct marks. The diagram derives the share of the goal, so never add it yourself. Never invent amounts or milestones: every number comes from the request. ${presentationInstruction("that names the goal and how far along it is")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    value: { type: "number", minimum: 0 },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    target: { type: "number", exclusiveMinimum: 0 },
    milestones: {
      type: "array",
      maxItems: LIMITS.milestones,
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number", exclusiveMinimum: 0 } },
        required: ["label", "value"],
      },
    },
  },
  required: ["valueLabel", "value", "targetLabel", "target"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const amount = requiredNumber(value.value, "value", { min: 0 });
  const target = requiredNumber(value.target, "target");
  if (target <= 0) throw new TypeError("target must be a finite number above zero");
  let milestones;
  if (value.milestones !== undefined) {
    requireList(value.milestones, "milestones", { min: 0, max: LIMITS.milestones, noun: "milestones" });
    milestones = value.milestones.map((milestone, index) => {
      const field = `milestones[${index}]`;
      requireObject(milestone, field);
      const level = requiredNumber(milestone.value, `${field}.value`);
      if (level <= 0 || level >= target) throw new TypeError(`${field}.value must be above zero and below the target`);
      return { label: requiredText(milestone.label, `${field}.label`, { max: LIMITS.label }), value: level };
    });
    if (milestones.some((milestone, index) => index > 0 && milestone.value <= milestones[index - 1].value)) throw new TypeError("milestones must be in rising order of value");
    if (milestones.length) requireDistinctText(milestones.map((milestone) => milestone.label), "Milestone labels");
  }
  thermometerScale(amount, target, milestones);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, targetLabel], "valueLabel and targetLabel");
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, valueLabel, value: amount, targetLabel, target, ...(milestones !== undefined ? { milestones } : {}) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutThermometer(parameters, measureText, localize);
  return {
    body: React.createElement(ThermometerBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
