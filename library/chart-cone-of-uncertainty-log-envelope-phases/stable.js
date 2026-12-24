import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ConeOfUncertaintyBody, layoutConeOfUncertainty } from "./chart-cone-of-uncertainty-log-envelope-phases.jsx";

export const id = "chart-cone-of-uncertainty-log-envelope-phases";

const LIMITS = Object.freeze({
  milestones: { min: 4, max: 7 }, phases: { min: 3, max: 6 }, label: 28, phase: 24, valueLabel: 60,
  upper: { min: 1, max: 16 }, lower: { min: 0.0625, max: 1 }, estimate: { min: 0.0625, max: 16 },
});

export const systemInstruction = `Show how wide an estimate range is at each of ${LIMITS.milestones.min} to ${LIMITS.milestones.max} ordered milestones, as multiples of the final or reference value on a logarithmic axis: a cone of uncertainty whose upper and lower curves narrow (or widen) through the phases between milestones, with the 1x line as the final actual. Use for software effort or cost estimates by project stage, forecast confidence by planning stage, market sizing ranges as research matures, or construction cost estimates by design stage.
Give valueLabel (1 to ${LIMITS.valueLabel} characters), saying what the multiples measure, such as "Cost estimate as a multiple of final cost".
Give the milestones in order, each with a label of 1 to ${LIMITS.label} characters, upperMultiple (${LIMITS.upper.min} to ${LIMITS.upper.max}) and lowerMultiple (${LIMITS.lower.min} to ${LIMITS.lower.max}): the highest and lowest the true value may be at that milestone, as multiples of the final value (4 means four times the final value, 0.25 a quarter of it). Every milestone but the last has upperMultiple greater than lowerMultiple; the last may close the range at 1 and 1. Optionally give estimateMultiple (${LIMITS.estimate.min} to ${LIMITS.estimate.max}), the estimate actually made at that milestone as a multiple of the final value, for every milestone or for none.
Give phases: exactly one fewer than the milestones, each a name of 1 to ${LIMITS.phase} characters for the span from one milestone to the next. Phases are drawn in order with equal widths, not to time scale. Use only multiples supplied by the request or established by a well-known published model it names; never invent them.
${presentationInstruction("that names what is being estimated")}`;

const milestoneProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  upperMultiple: { type: "number", minimum: LIMITS.upper.min, maximum: LIMITS.upper.max, description: "Highest value at this milestone as a multiple of the final value; 2 means twice the final value." },
  lowerMultiple: { type: "number", minimum: LIMITS.lower.min, maximum: LIMITS.lower.max, description: "Lowest value at this milestone as a multiple of the final value; 0.5 means half the final value." },
  estimateMultiple: { type: "number", minimum: LIMITS.estimate.min, maximum: LIMITS.estimate.max, description: "Optional estimate made at this milestone as a multiple of the final value; every milestone or none." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    milestones: {
      type: "array", minItems: LIMITS.milestones.min, maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["label", "upperMultiple", "lowerMultiple"] },
    },
    phases: { type: "array", minItems: LIMITS.phases.min, maxItems: LIMITS.phases.max, items: { type: "string", minLength: 1, maxLength: LIMITS.phase } },
  },
  required: ["valueLabel", "milestones", "phases"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index, count) {
  const path = `milestones[${index}]`;
  requireKnownFields(milestone, path, milestoneProperties);
  const upperMultiple = requiredNumber(milestone.upperMultiple, `${path}.upperMultiple`, LIMITS.upper);
  const lowerMultiple = requiredNumber(milestone.lowerMultiple, `${path}.lowerMultiple`, LIMITS.lower);
  if (index < count - 1 && !(upperMultiple > lowerMultiple)) throw new TypeError(`${path}.upperMultiple must be greater than lowerMultiple; only the last milestone may close the range`);
  return {
    label: requiredText(milestone.label, `${path}.label`, { max: LIMITS.label }), upperMultiple, lowerMultiple,
    ...(milestone.estimateMultiple !== undefined && { estimateMultiple: requiredNumber(milestone.estimateMultiple, `${path}.estimateMultiple`, LIMITS.estimate) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const list = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" });
  const milestones = list.map((milestone, index) => validMilestone(milestone, index, list.length));
  requireDistinctText(milestones.map((milestone) => milestone.label), "milestone labels");
  requireAllOrNone(milestones, "estimateMultiple", "Give estimateMultiple for every milestone or for none");
  const phases = requireList(value.phases, "phases", { ...LIMITS.phases, noun: "phases" }).map((phase, index) => requiredText(phase, `phases[${index}]`, { max: LIMITS.phase }));
  if (phases.length !== milestones.length - 1) throw new TypeError(`Give exactly one phase between each pair of milestones: ${milestones.length - 1} phases for ${milestones.length} milestones, received ${phases.length}`);
  requireDistinctText(phases, "phases");
  return { ...presentationText(value), valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }), milestones, phases };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutConeOfUncertainty(parameters, measureText, options, localize);
  return { body: React.createElement(ConeOfUncertaintyBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
