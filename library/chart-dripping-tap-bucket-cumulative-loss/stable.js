import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { DrippingBucketBody, layoutDrippingBucket } from "./chart-dripping-tap-bucket-cumulative-loss.jsx";

export const id = "chart-dripping-tap-bucket-cumulative-loss";

const LIMITS = Object.freeze({
  observations: { min: 3, max: 8 }, label: 12, valueLabel: 28, capacityLabel: 28, timeUnit: 12, prefix: 3, suffix: 8, value: 1e12,
});

export const systemInstruction = `Show small recurring losses adding up toward a limit as a dripping tap over a bucket cut open down its axis: ${LIMITS.observations.min} to ${LIMITS.observations.max} losses at equal periods stack as layers of water, each as thick as its loss, so the water surface is the latest running total; the bucket's rim is the supplied capacity, and the diagram derives how many periods remain until the bucket is full if the latest loss repeats. Use for revenue leakage against a write-off tolerance, churned seats against a retention allowance, unplanned downtime against a service budget, scrap against a waste allowance, or cost overruns against a contingency.
Give the observations in time order, oldest first and latest last, one per equal period, each with a label of 1 to ${LIMITS.label} characters naming its period (such as Jan or Q3) and a value: the amount lost in that period alone, greater than 0. Give capacity, the supplied limit the losses add up toward, greater than the sum of every value, and capacityLabel (1 to ${LIMITS.capacityLabel} characters) naming it, such as Write-off tolerance. valueLabel (1 to ${LIMITS.valueLabel} characters) names what is lost, such as Revenue leaked. timeUnit (1 to ${LIMITS.timeUnit} characters) is the plural name of the periods, such as months or quarters. prefix (at most ${LIMITS.prefix} characters, such as $) and suffix (at most ${LIMITS.suffix} characters, such as K or hours) are optional and shared by every value. Take every loss, the capacity and the periods from the request; never invent or estimate a number.
${presentationInstruction("that names the losses adding up")}`;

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
      type: "array", minItems: LIMITS.observations.min, maxItems: LIMITS.observations.max, description: "Amount lost in each equal period, oldest first.",
      items: { type: "object", additionalProperties: false, properties: observationProperties, required: ["label", "value"] },
    },
    capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "The limit drawn as the bucket's rim, above the sum of every loss." },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.capacityLabel },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    timeUnit: { type: "string", minLength: 1, maxLength: LIMITS.timeUnit, description: "Plural name of the periods, such as months." },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["observations", "capacity", "capacityLabel", "valueLabel", "timeUnit"],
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
  if (!(value > 0)) throw new TypeError(`${path}.value must be greater than 0: each period adds a loss`);
  return { label: requiredText(observation.label, `${path}.label`, { max: LIMITS.label }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const observations = requireList(value.observations, "observations", { ...LIMITS.observations, noun: "observations" }).map(validObservation);
  requireDistinctText(observations.map((observation) => observation.label), "observation labels");
  const capacity = requiredNumber(value.capacity, "capacity", { min: 0, max: LIMITS.value });
  const total = sumAmounts(observations.map((observation) => observation.value));
  if (!(total < capacity)) throw new TypeError(`capacity must be greater than the sum of every loss (${total}): the bucket must not be full yet`);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    observations,
    capacity,
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    timeUnit: requiredText(value.timeUnit, "timeUnit", { max: LIMITS.timeUnit }),
    ...(prefix && { prefix }),
    ...(suffix && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDrippingBucket(parameters, measureText, options, localize);
  return { body: React.createElement(DrippingBucketBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
