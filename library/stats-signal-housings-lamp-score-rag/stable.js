import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireChoice, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredText, labelComparisonKey, optionalText,
} from "svgdiagram-ai/kit";
import { LAMP_COUNT, SIGNAL_TONES, SignalHousingsBody, layoutSignalHousings } from "./stats-signal-housings-lamp-score-rag.jsx";

export const id = "stats-signal-housings-lamp-score-rag";

const LIMITS = Object.freeze({ housings: { min: 3, max: 7 }, name: 24, status: 14, description: 56, valueLabel: 28, targetLabel: 24 });

export const systemInstruction = `Show ${LIMITS.housings.min} to ${LIMITS.housings.max} tracked items as a row of solid signal housings, each with ${LAMP_COUNT} hooded lamps lit from the bottom up to its score and in the color of its red, amber or green status, with an optional target level marked on each housing's rim. Use for a portfolio RAG board: project or workstream health, supplier risk, OKR confidence, service readiness.
Give valueLabel, 1 to ${LIMITS.valueLabel} characters naming what the score measures. Give the housings, one per tracked item, in the request's order, each with a name of 1 to ${LIMITS.name} characters; value, its whole-number score from 0 to ${LAMP_COUNT}; status, the status text of 1 to ${LIMITS.status} characters; tone, the status color: positive (green), warning (amber) or negative (red), as the request rates it, never derived from the score; and a description of 1 to ${LIMITS.description} characters saying specifically why. Items sharing a status text share its tone. Optionally give target, the whole-number level from 1 to ${LAMP_COUNT} each item aims for, for every item or for none, with targetLabel of 1 to ${LIMITS.targetLabel} characters naming it. Take scores and targets only from the request; never invent them.
${presentationInstruction("that names the portfolio")}`;

const housingProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "integer", minimum: 0, maximum: LAMP_COUNT, description: `Score shown as the number of lamps lit from the bottom, 0 to ${LAMP_COUNT}.` },
  status: { type: "string", minLength: 1, maxLength: LIMITS.status },
  tone: { type: "string", enum: SIGNAL_TONES },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  target: { type: "integer", minimum: 1, maximum: LAMP_COUNT, description: `Whole-number target level marked on the housing, 1 to ${LAMP_COUNT}.` },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    housings: {
      type: "array", minItems: LIMITS.housings.min, maxItems: LIMITS.housings.max,
      items: { type: "object", additionalProperties: false, properties: housingProperties, required: ["name", "value", "status", "tone", "description"] },
    },
  },
  required: ["valueLabel", "housings"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function wholeLevel(value, field, min) {
  if (!Number.isInteger(value) || value < min || value > LAMP_COUNT) throw new TypeError(`${field} must be a whole number from ${min} to ${LAMP_COUNT}`);
  return value;
}

function validHousing(housing, index) {
  const path = `housings[${index}]`;
  requireObject(housing, path);
  requireKnownFields(housing, path, housingProperties);
  return {
    name: requiredText(housing.name, `${path}.name`, { max: LIMITS.name }),
    value: wholeLevel(housing.value, `${path}.value`, 0),
    status: requiredText(housing.status, `${path}.status`, { max: LIMITS.status }),
    tone: requireChoice(housing.tone, `${path}.tone`, SIGNAL_TONES),
    description: requiredText(housing.description, `${path}.description`, { max: LIMITS.description }),
    ...(housing.target !== undefined && { target: wholeLevel(housing.target, `${path}.target`, 1) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const housings = requireList(value.housings, "housings", { ...LIMITS.housings, noun: "housings" }).map(validHousing);
  requireDistinctText(housings.map((housing) => housing.name), "housing names");
  requireAllOrNone(housings, "target", "housings[].target must be given for every housing or for none");
  const tones = new Map();
  for (const housing of housings) {
    const key = labelComparisonKey(housing.status);
    if (tones.has(key) && tones.get(key) !== housing.tone) throw new TypeError(`status "${housing.status}" must keep one tone; it is given as ${tones.get(key)} and ${housing.tone}`);
    tones.set(key, housing.tone);
  }
  const targeted = housings[0].target !== undefined;
  const targetLabel = optionalText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  if (targeted && targetLabel === undefined) throw new TypeError("targetLabel is required when housings have targets");
  if (!targeted && targetLabel !== undefined) throw new TypeError("targetLabel names the targets, so give it only with housings[].target");
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(targetLabel !== undefined && { targetLabel }),
    housings,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSignalHousings(parameters, measureText, options);
  return { body: React.createElement(SignalHousingsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
