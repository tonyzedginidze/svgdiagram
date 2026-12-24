import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ControlChartBody, layoutControlChart } from "./chart-control-limit-shelves-ribbon.jsx";

export const id = "chart-control-limit-shelves-ribbon";

const LIMITS = Object.freeze({ observations: { min: 16, max: 30 }, label: 4, heading: 28, unit: 12, value: 1e9 });

export const systemInstruction = `Show an individuals control chart: one process measure sampled in time order runs as a ribbon through every sample, and the chart derives the center line (the mean), the upper and lower control limits (three sigma either side, with sigma estimated from the average moving range) and zones A, B and C at three, two and one sigma, then marks the points that break the Western Electric rules: a point beyond a limit, 2 of 3 beyond zone B, 4 of 5 beyond zone C, or 8 in a row on one side of the center line. Use for any measure where the question is whether a process is stable: handle time per day, fill weight per batch, cycle time per week, defect rate per shift, latency per hour.
Give ${LIMITS.observations.min} to ${LIMITS.observations.max} observations in time order, each with a label of 1 to ${LIMITS.label} characters naming its sample (such as 7, W12 or D3) and a value, the measured number. Take every value from the request; never invent, estimate or smooth a value, and never supply limits: they are derived.
periodLabel (1 to ${LIMITS.heading} characters) names what the samples are, such as Working day; valueLabel (1 to ${LIMITS.heading} characters) names the measure, such as Handle time; unit (optional, up to ${LIMITS.unit} characters) is the measure's unit, such as min.
${presentationInstruction("that names the measure and whether it stayed in control")}`;

const observationProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: -LIMITS.value, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    observations: {
      type: "array", minItems: LIMITS.observations.min, maxItems: LIMITS.observations.max, description: "Samples of one measure in time order.",
      items: { type: "object", additionalProperties: false, properties: observationProperties, required: ["label", "value"] },
    },
    periodLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    unit: { type: "string", maxLength: LIMITS.unit },
  },
  required: ["observations", "periodLabel", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Process accent", optional: true },
};

function validObservation(observation, index) {
  const path = `observations[${index}]`;
  requireObject(observation, path);
  requireKnownFields(observation, path, observationProperties);
  return {
    label: requiredExactText(observation.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(observation.value, `${path}.value`, { min: -LIMITS.value, max: LIMITS.value }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const observations = requireList(value.observations, "observations", { ...LIMITS.observations, noun: "observations" }).map(validObservation);
  const labels = observations.map((observation) => observation.label);
  if (new Set(labels).size !== labels.length) throw new TypeError("observations must have different labels");
  if (observations.every((observation, index) => index === 0 || observation.value === observations[index - 1].value)) {
    throw new TypeError("observations need at least one change between consecutive values to estimate sigma from the moving range");
  }
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value), observations,
    periodLabel: requiredText(value.periodLabel, "periodLabel", { max: LIMITS.heading }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading }),
    ...(unit !== undefined && { unit }),
  };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutControlChart(parameters, measureText, options, localize);
  return { body: React.createElement(ControlChartBody, { layout, options, accent: options.accent ?? theme.colors.accent }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
