import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BathtubSectionBody, layoutBathtubSection } from "./chart-bathtub-section-hazard-regimes.jsx";

export const id = "chart-bathtub-section-hazard-regimes";

const LIMITS = Object.freeze({ periods: { min: 6, max: 20 }, period: 8, phase: 24, description: 64, heading: 28, value: 1e9 });
const PHASE_COUNT = 3;

export const systemInstruction = `Show a bathtub curve as a bathtub cut through its length: the tub's inner floor is the rate per period on one scale from zero, high early, low through the middle and rising late, and its interior is split into three phases, early failures, useful life and wear-out, named in the request's terms. Use for any rate that falls, settles and then rises with age or tenure: equipment failure rate by years in service, customer churn by months since signup, employee attrition by tenure, defect rate by product age.
Give ${LIMITS.periods.min} to ${LIMITS.periods.max} periods in time order, consecutive and of equal length, each with a label of 1 to ${LIMITS.period} characters (such as 1, Y3 or M12) and a value: the rate in that period, zero or more. Take every value from the request; never invent or estimate a rate.
Give exactly ${PHASE_COUNT} phases in order, each with a label of 1 to ${LIMITS.phase} characters, a description of 1 to ${LIMITS.description} characters saying specifically what drives the rate in that phase, and start: the exact label of the period where the phase begins. The first phase starts at the first period, and each later phase starts after the one before it; take the boundaries from the request.
periodLabel (1 to ${LIMITS.heading} characters) names what the periods count, such as Years in service; valueLabel (1 to ${LIMITS.heading} characters) names what the values measure, such as Failures per 1,000 units.
${presentationInstruction("that names the rate and what it ages over")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.period },
  value: { type: "number", minimum: 0, maximum: LIMITS.value },
};

const phaseProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.phase },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  start: { type: "string", minLength: 1, maxLength: LIMITS.period, description: "Exact label of the period where the phase begins." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: {
      type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, description: "Consecutive equal-length periods in time order, each with its rate.",
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "value"] },
    },
    phases: {
      type: "array", minItems: PHASE_COUNT, maxItems: PHASE_COUNT, description: "Early failures, useful life and wear-out, in that order, named in the request's terms.",
      items: { type: "object", additionalProperties: false, properties: phaseProperties, required: ["label", "description", "start"] },
    },
    periodLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
  },
  required: ["periods", "phases", "periodLabel", "valueLabel"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPeriod(period, index) {
  const path = `periods[${index}]`;
  requireObject(period, path);
  requireKnownFields(period, path, periodProperties);
  return {
    label: requiredExactText(period.label, `${path}.label`, { max: LIMITS.period }),
    value: requiredNumber(period.value, `${path}.value`, { min: 0, max: LIMITS.value }),
  };
}

function validPhase(phase, index, labels) {
  const path = `phases[${index}]`;
  requireObject(phase, path);
  requireKnownFields(phase, path, phaseProperties);
  const start = requiredExactText(phase.start, `${path}.start`, { max: LIMITS.period });
  if (!labels.includes(start)) throw new TypeError(`${path}.start must be the exact label of one of the periods; "${start}" is not`);
  return {
    label: requiredText(phase.label, `${path}.label`, { max: LIMITS.phase }),
    description: requiredText(phase.description, `${path}.description`, { max: LIMITS.description }),
    start,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map(validPeriod);
  const labels = periods.map((period) => period.label);
  if (new Set(labels).size !== labels.length) throw new TypeError("periods must have different labels");
  if (!periods.some((period) => period.value > 0)) throw new TypeError("periods need at least one value above zero to set the scale");
  const phases = requireList(value.phases, "phases", { min: PHASE_COUNT, max: PHASE_COUNT, noun: "phases" }).map((phase, index) => validPhase(phase, index, labels));
  requireDistinctText(phases.map((phase) => phase.label), "phase labels");
  const starts = phases.map((phase) => labels.indexOf(phase.start));
  if (starts[0] !== 0) throw new TypeError(`phases[0].start must be the first period, "${labels[0]}"`);
  starts.slice(1).forEach((start, index) => {
    if (start <= starts[index]) throw new TypeError(`phases[${index + 1}].start must come after phases[${index}].start`);
  });
  return {
    ...presentationText(value), periods, phases,
    periodLabel: requiredText(value.periodLabel, "periodLabel", { max: LIMITS.heading }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBathtubSection(parameters, measureText, options, localize);
  return { body: React.createElement(BathtubSectionBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
