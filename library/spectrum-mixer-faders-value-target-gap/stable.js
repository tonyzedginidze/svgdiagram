import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MixerBody, SCALE, layoutMixer } from "./spectrum-mixer-faders-value-target-gap.jsx";

export const id = "spectrum-mixer-faders-value-target-gap";

const LIMITS = Object.freeze({ rows: [3, 7], label: 14, pole: 16, heading: 20 });

export const systemInstruction = `Show a profile of several traits against a second profile as the faders of a mixing console: one channel per trait, a fader cap resting at the trait's value and a flag at its target on one shared ${SCALE.min} to ${SCALE.max} scale, with the slot between them lit so every gap is a visible length. It suits product positioning today against a target, a team's working style against what a role needs, a current against a target operating model, or a brand's personality against a competitor's. Give valueLabel and targetLabel, each 1–${LIMITS.heading} characters and different, naming the two profiles in the request's terms, such as Today and 2027 target or Us and Competitor. Give three to seven rows in the request's order. Each row has a distinct label of 1–${LIMITS.label} characters naming the trait, a low and a high of 1–${LIMITS.pole} characters each naming its two opposite poles, different from each other, and a value and a target from ${SCALE.min} to ${SCALE.max} with at most one decimal, where ${SCALE.min} is fully the low pole and ${SCALE.max} fully the high pole. Neither pole is better than the other. Never invent scores: every number comes from the request, on the request's own ${SCALE.min} to ${SCALE.max} scale. ${presentationInstruction("that names the profile and where the two profiles differ most")}`;

const scoreSchema = { type: "number", minimum: SCALE.min, maximum: SCALE.max, multipleOf: 0.1 };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    rows: {
      type: "array",
      minItems: LIMITS.rows[0],
      maxItems: LIMITS.rows[1],
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          low: { type: "string", minLength: 1, maxLength: LIMITS.pole },
          high: { type: "string", minLength: 1, maxLength: LIMITS.pole },
          value: scoreSchema,
          target: scoreSchema,
        },
        required: ["label", "low", "high", "value", "target"],
      },
    },
  },
  required: ["valueLabel", "targetLabel", "rows"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validScore(value, field) {
  const score = requiredNumber(value, field, { min: SCALE.min, max: SCALE.max });
  if (!Number.isInteger(Number((score * 10).toFixed(6)))) throw new TypeError(`${field} must have at most one decimal`);
  return score;
}

function validRow(row, index) {
  const field = `rows[${index}]`;
  requireObject(row, field);
  const low = requiredText(row.low, `${field}.low`, { max: LIMITS.pole });
  const high = requiredText(row.high, `${field}.high`, { max: LIMITS.pole });
  requireDistinctText([low, high], `${field}.low and ${field}.high`);
  return {
    label: requiredText(row.label, `${field}.label`, { max: LIMITS.label }),
    low,
    high,
    value: validScore(row.value, `${field}.value`),
    target: validScore(row.target, `${field}.target`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.rows, "rows", { min: LIMITS.rows[0], max: LIMITS.rows[1], noun: "rows" });
  const rows = value.rows.map(validRow);
  requireDistinctText(rows.map((row) => row.label), "Row labels");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, targetLabel], "valueLabel and targetLabel");
  return { ...presentationText(value), valueLabel, targetLabel, rows };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMixer(parameters, measureText, localize);
  return {
    body: React.createElement(MixerBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
