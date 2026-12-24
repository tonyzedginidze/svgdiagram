import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { HourglassBody, hourglassSandGeometry, layoutHourglass, minimumRemainingLevel, minimumSandBand } from "./chart-hourglass-remaining-spent-strata.jsx";

export const id = "chart-hourglass-remaining-spent-strata";

const LIMITS = Object.freeze({ segments: [2, 5], label: 24, heading: 20, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one finite allowance being used up as an hourglass: the sand still in the upper bulb is what remains, and the sand in the lower bulb is what has been used, stacked as one layer per part, with every sand area proportional to its amount. It suits a budget spent by category, sprint hours used by workstream, a quota consumed by team, or leave days taken by type. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give capacityLabel (1–${LIMITS.heading} characters) naming the whole allowance and capacity, its amount as a finite number above zero. Give valueLabel and remainingLabel, each 1–${LIMITS.heading} characters, naming the used and the remaining state in the request's terms, such as Spent and Remaining. Give two to five segments in the request's order, each with a distinct label of 1–${LIMITS.label} characters and a value above zero, the amount used, in the same unit as capacity; together they never exceed capacity, and each layer and any positive remaining amount must be large enough to draw visibly. The diagram derives the used total, the remaining amount and every share, so never add them yourself. Never invent amounts: every number comes from the request. ${presentationInstruction("that names the allowance and how much of it is left")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    capacity: { type: "number", exclusiveMinimum: 0 },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    segments: {
      type: "array",
      minItems: LIMITS.segments[0],
      maxItems: LIMITS.segments[1],
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number", exclusiveMinimum: 0 } },
        required: ["label", "value"],
      },
    },
  },
  required: ["capacityLabel", "capacity", "valueLabel", "remainingLabel", "segments"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

const positive = (value, field) => {
  const amount = requiredNumber(value, field);
  if (amount <= 0) throw new TypeError(`${field} must be a finite number above zero`);
  return amount;
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.segments, "segments", { min: LIMITS.segments[0], max: LIMITS.segments[1], noun: "used parts" });
  const segments = value.segments.map((segment, index) => {
    const field = `segments[${index}]`;
    requireObject(segment, field);
    return { label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }), value: positive(segment.value, `${field}.value`) };
  });
  requireDistinctText(segments.map((segment) => segment.label), "Segment labels");
  const capacity = positive(value.capacity, "capacity");
  const remaining = sumAmounts([capacity, ...segments.map((segment) => -segment.value)]);
  if (!Number.isFinite(remaining)) throw new TypeError("segments total must be finite; give every amount in a common larger unit or magnitude");
  if (remaining < 0) throw new TypeError("segments together must not exceed capacity");
  const sand = hourglassSandGeometry(capacity, segments.map((segment) => segment.value));
  const thin = segments.findIndex((_, index) => sand.surfaces[index] - sand.surfaces[index + 1] < minimumSandBand);
  if (thin >= 0) throw new TypeError(`segments[${thin}].cannot be drawn as a distinct sand layer with these amounts`);
  if (remaining > 0 && sand.level < minimumRemainingLevel) throw new TypeError("the remaining amount is too small relative to the allowance to draw visibly");
  const capacityLabel = requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.heading });
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.heading });
  requireDistinctText([capacityLabel, valueLabel, remainingLabel], "capacityLabel, valueLabel and remainingLabel");
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, capacityLabel, capacity, valueLabel, remainingLabel, segments };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHourglass(parameters, measureText, localize);
  return {
    body: React.createElement(HourglassBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
