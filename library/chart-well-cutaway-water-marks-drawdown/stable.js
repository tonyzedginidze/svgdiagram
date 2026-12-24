import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { WellCutawayBody, layoutWellCutaway } from "./chart-well-cutaway-water-marks-drawdown.jsx";

export const id = "chart-well-cutaway-water-marks-drawdown";

const LIMITS = Object.freeze({
  observations: { min: 4, max: 10 }, label: 12, valueLabel: 28, minimumLabel: 28, timeUnit: 12, prefix: 3, suffix: 8, value: 1e12,
});

export const systemInstruction = `Show a stock running down toward a floor as a stone well cut open down its axis: ${LIMITS.observations.min} to ${LIMITS.observations.max} levels recorded at equal periods are dated water marks etched on the shaft wall at their exact heights, the latest is the water surface, a red line marks the minimum, and the diagram derives how many periods remain until the minimum if the latest drop repeats. Use for cash reserve against a minimum balance, a talent bench against a hiring floor, a lead pool against a pipeline target, inventory against safety stock, or budget left against a contingency line.
Give the observations in time order, oldest first and latest last, one per equal period, each with a label of 1 to ${LIMITS.label} characters naming its period (such as Jan or Q3) and a value: the level at that period, at least 0. Every value must be lower than the one before it. Give minimum, the supplied floor level, at least 0, and minimumLabel (1 to ${LIMITS.minimumLabel} characters) naming it, such as Covenant minimum. valueLabel (1 to ${LIMITS.valueLabel} characters) names what the levels measure, such as Cash balance. timeUnit (1 to ${LIMITS.timeUnit} characters) is the plural name of the periods, such as months or quarters. prefix (at most ${LIMITS.prefix} characters, such as $) and suffix (at most ${LIMITS.suffix} characters, such as M or hires) are optional and shared by every value. Take every level, the minimum and the periods from the request; never invent or estimate a number.
${presentationInstruction("that names the stock running down")}`;

const observationProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    observations: {
      type: "array", minItems: LIMITS.observations.min, maxItems: LIMITS.observations.max, description: "Levels at equal periods, oldest first, each lower than the one before.",
      items: { type: "object", additionalProperties: false, properties: observationProperties, required: ["label", "value"] },
    },
    minimum: { type: "number", minimum: 0, maximum: LIMITS.value, description: "The floor level drawn as the red line." },
    minimumLabel: { type: "string", minLength: 1, maxLength: LIMITS.minimumLabel },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    timeUnit: { type: "string", minLength: 1, maxLength: LIMITS.timeUnit, description: "Plural name of the periods, such as months." },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["observations", "minimum", "minimumLabel", "valueLabel", "timeUnit"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validObservation(observation, index) {
  const path = `observations[${index}]`;
  requireObject(observation, path);
  requireKnownFields(observation, path, observationProperties);
  return {
    label: requiredText(observation.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(observation.value, `${path}.value`, { min: 0, max: LIMITS.value }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const observations = requireList(value.observations, "observations", { ...LIMITS.observations, noun: "observations" }).map(validObservation);
  requireDistinctText(observations.map((observation) => observation.label), "observation labels");
  observations.slice(1).forEach((observation, index) => {
    if (!(observation.value < observations[index].value)) {
      throw new TypeError(`observations[${index + 1}].value must be lower than observations[${index}].value: the levels must fall at every period`);
    }
  });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    observations,
    minimum: requiredNumber(value.minimum, "minimum", { min: 0, max: LIMITS.value }),
    minimumLabel: requiredText(value.minimumLabel, "minimumLabel", { max: LIMITS.minimumLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    timeUnit: requiredText(value.timeUnit, "timeUnit", { max: LIMITS.timeUnit }),
    ...(prefix && { prefix }),
    ...(suffix && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWellCutaway(parameters, measureText, options, localize);
  return { body: React.createElement(WellCutawayBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
