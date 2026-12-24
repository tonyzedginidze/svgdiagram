import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, calendarDay, optionalText, presentationInstruction, presentationText, requireChoice, requireDistinctText,
  requireKnownFields, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CandleBody, TIME_UNITS, checkCandleProportions, layoutCandle } from "./chart-candle-two-flames-depletion.jsx";

export const id = "chart-candle-two-flames-depletion";

const LIMITS = Object.freeze({ label: 24, heading: 16, capacityLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one finite capacity being consumed from two sides at once as a candle burning at both ends: the candle's original length is the starting capacity on a ruler, each end has burned back by what its demand has used so far, wax pooled beneath, and the remaining body between the two flames is what is left. Rings on the candle mark one period of burn at each end's rate, and the point where the flames meet marks how many periods remain. It suits a team covering two fronts, cash consumed by two programmes, server capacity drawn by two workloads, or a budget split between run and change work.
Give capacityLabel (1–${LIMITS.capacityLabel} characters) naming the starting amount, and capacity, that amount as a finite number above zero. Give optional prefix (1–${LIMITS.prefix} characters, a currency marker) and optional suffix (1–${LIMITS.suffix} characters, the unit or magnitude) only when the request states them. Give left and right, the two demands, each with label (1–${LIMITS.label} characters) naming it, value, the amount it has used so far (zero or more), and demandRate, the amount it uses per period (above zero), all in the capacity's unit; the two values together stay below capacity. Give timeUnit, the period of the rates: ${TIME_UNITS.join(", ")}. Give optional start, the YYYY-MM-DD date the stated amounts describe, only when the request states it. Give valueLabel and remainingLabel (1–${LIMITS.heading} characters each) naming the used and the remaining state, such as Spent and Left, and depletionLabel (1–${LIMITS.heading} characters) naming the moment the capacity runs out, such as Hours run out. The diagram derives the remaining amount, the periods left and the run-out date at the current rates, so never add them yourself. Never invent amounts, rates or dates: every number comes from the request. ${presentationInstruction("that names the capacity and its two demands")}`;

const endProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  demandRate: { type: "number", exclusiveMinimum: 0 },
};
const endSchema = { type: "object", additionalProperties: false, properties: endProperties, required: ["label", "value", "demandRate"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.capacityLabel },
    capacity: { type: "number", exclusiveMinimum: 0 },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    left: endSchema,
    right: endSchema,
    timeUnit: { type: "string", enum: TIME_UNITS },
    start: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    depletionLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
  },
  required: ["capacityLabel", "capacity", "left", "right", "timeUnit", "valueLabel", "remainingLabel", "depletionLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validEnd(end, path) {
  requireObject(end, path);
  requireKnownFields(end, path, endProperties);
  const value = requiredNumber(end.value, `${path}.value`, { min: 0 });
  const demandRate = requiredNumber(end.demandRate, `${path}.demandRate`);
  if (demandRate <= 0) throw new TypeError(`${path}.demandRate must be a finite number above zero`);
  return { label: requiredText(end.label, `${path}.label`, { max: LIMITS.label }), value, demandRate };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const capacity = requiredNumber(value.capacity, "capacity");
  if (capacity <= 0) throw new TypeError("capacity must be a finite number above zero");
  const left = validEnd(value.left, "left"), right = validEnd(value.right, "right");
  requireDistinctText([left.label, right.label], "left.label and right.label");
  checkCandleProportions({ capacity, left, right });
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, remainingLabel], "valueLabel and remainingLabel");
  const result = {
    ...presentationText(value),
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel }),
    capacity, left, right,
    timeUnit: requireChoice(value.timeUnit, "timeUnit", TIME_UNITS),
    valueLabel, remainingLabel,
    depletionLabel: requiredText(value.depletionLabel, "depletionLabel", { max: LIMITS.heading }),
  };
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) result[key] = text;
  }
  if (value.start !== undefined) {
    calendarDay(value.start, "start");
    result.start = value.start;
  }
  return result;
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCandle(parameters, measureText, options, localize);
  return { body: React.createElement(CandleBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
