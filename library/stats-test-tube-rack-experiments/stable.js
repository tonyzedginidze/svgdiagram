import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, STATUS_TONE_IDS, optionalText, presentationInstruction, presentationText, requireChoice, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TubeRackBody, layoutTubeRack } from "./stats-test-tube-rack-experiments.jsx";

export const id = "stats-test-tube-rack-experiments";

const LIMITS = Object.freeze({ tubes: { min: 4, max: 10 }, label: 20, status: 18, heading: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.tubes.min} to ${LIMITS.tubes.max} running or finished trials as glass test tubes standing in one rack: each tube fills to the share of its target collected so far, its liquid takes the colour of the result so far, and a concluded trial is stoppered. It suits A/B tests filling toward their planned sample, pilot programmes enrolling toward a sign-up goal, clinical study sites recruiting toward quota, or product experiments gathering responses. Give optional prefix (1–${LIMITS.prefix} characters, a common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit) only when the request states them. Give valueLabel and targetLabel, each 1–${LIMITS.heading} characters, naming what has been collected and the planned amount in the request's terms, such as Users enrolled and Planned sample. Give the tubes in the request's order, each with a distinct label of 1–${LIMITS.label} characters naming the trial, value, the amount collected so far, from zero up to target, and target, the planned amount above zero, both in one common unit; status, 1–${LIMITS.status} characters, the result so far as the request states it (such as +2.1% so far, No difference, Too early); optional tone, the result's polarity only when the request states it: positive, negative, neutral or warning, left out when there is no read yet; and concluded, true when the trial has ended and false while it runs. When any tube is concluded, give concludedLabel, 1–${LIMITS.heading} characters, naming that state, such as Test concluded. Never invent amounts or results: every number and status comes from the request. ${presentationInstruction("that names the trials and how far they have run")}`;

const tubeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  target: { type: "number", exclusiveMinimum: 0 },
  status: { type: "string", minLength: 1, maxLength: LIMITS.status },
  tone: { type: "string", enum: STATUS_TONE_IDS },
  concluded: { type: "boolean" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    concludedLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    tubes: {
      type: "array",
      minItems: LIMITS.tubes.min,
      maxItems: LIMITS.tubes.max,
      items: { type: "object", additionalProperties: false, properties: tubeProperties, required: ["label", "value", "target", "status", "concluded"] },
    },
  },
  required: ["valueLabel", "targetLabel", "tubes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validTube(tube, index) {
  const path = `tubes[${index}]`;
  requireObject(tube, path);
  requireKnownFields(tube, path, tubeProperties);
  const target = requiredNumber(tube.target, `${path}.target`);
  if (target <= 0) throw new TypeError(`${path}.target must be a finite number above zero`);
  const value = requiredNumber(tube.value, `${path}.value`, { min: 0, max: target });
  if (typeof tube.concluded !== "boolean") throw new TypeError(`${path}.concluded must be true or false`);
  return {
    label: requiredText(tube.label, `${path}.label`, { max: LIMITS.label }),
    value, target,
    status: requiredText(tube.status, `${path}.status`, { max: LIMITS.status }),
    ...(tube.tone === undefined ? {} : { tone: requireChoice(tube.tone, `${path}.tone`, STATUS_TONE_IDS) }),
    concluded: tube.concluded,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const tubes = requireList(value.tubes, "tubes", { ...LIMITS.tubes, noun: "tubes" }).map(validTube);
  requireDistinctText(tubes.map((tube) => tube.label), "Tube labels");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, targetLabel], "valueLabel and targetLabel");
  const concludedLabel = optionalText(value.concludedLabel, "concludedLabel", { max: LIMITS.heading });
  const anyConcluded = tubes.some((tube) => tube.concluded);
  if (anyConcluded && concludedLabel === undefined) throw new TypeError("concludedLabel is required when any tube is concluded");
  if (!anyConcluded && concludedLabel !== undefined) throw new TypeError("concludedLabel names the concluded state, so give it only when a tube is concluded");
  const units = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) units[key] = text;
  }
  return { ...presentationText(value), ...units, valueLabel, targetLabel, ...(concludedLabel === undefined ? {} : { concludedLabel }), tubes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTubeRack(parameters, measureText, options, localize);
  return { body: React.createElement(TubeRackBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
