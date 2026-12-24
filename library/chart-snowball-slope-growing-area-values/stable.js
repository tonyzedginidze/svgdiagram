import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber,
} from "svgdiagram-ai/kit";
import { SnowballBody, layoutSnowball, minimumSnowballRadius, snowballRadii } from "./chart-snowball-slope-growing-area-values.jsx";

export const id = "chart-snowball-slope-growing-area-values";

const LIMITS = Object.freeze({ bars: [3, 6], label: 10, prefix: 3, suffix: 12 });

export const systemInstruction = `Show an amount that keeps growing as a snowball rolling down a slope: one ball per period, each with an area proportional to its value, so the build-up is seen as the ball swelling. It suits compounding savings or debt, recurring revenue, a user base, a backlog, or a habit that adds up. Give optional prefix (1–${LIMITS.prefix} characters, the common currency marker) and optional suffix (1–${LIMITS.suffix} characters, the common unit or magnitude) only when the request states them. Give three to six bars in time order, each with a distinct label of 1–${LIMITS.label} characters, the period as the request writes it (a year, quarter or month), and a value above zero in one unit. Values never fall from one period to the next: a snowball only grows, so this design cannot show a decline. Each value must be large enough relative to the largest to draw a visible ball. Never invent, round or interpolate values: every number comes from the request. ${presentationInstruction("that names what has grown")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bars: {
      type: "array",
      minItems: LIMITS.bars[0],
      maxItems: LIMITS.bars[1],
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number", exclusiveMinimum: 0 } },
        required: ["label", "value"],
      },
    },
  },
  required: ["bars"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.bars, "bars", { min: LIMITS.bars[0], max: LIMITS.bars[1], noun: "bars" });
  const bars = value.bars.map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    const amount = requiredNumber(bar.value, `${field}.value`);
    if (amount <= 0) throw new TypeError(`${field}.value must be a finite number above zero`);
    const label = optionalTimeLabel(bar.label, `${field}.label`, { max: LIMITS.label });
    if (label === undefined) throw new TypeError(`${field}.label must name the period`);
    return { label, value: amount };
  });
  requireDistinctText(bars.map((bar) => bar.label), "Bar labels");
  const fall = bars.findIndex((bar, index) => index > 0 && bar.value < bars[index - 1].value);
  if (fall >= 0) throw new TypeError(`bars[${fall}].value is below the period before it; a snowball only grows, so use a line or column chart for values that fall`);
  const tooSmall = snowballRadii(bars.map((bar) => bar.value)).findIndex((radius) => radius < minimumSnowballRadius);
  if (tooSmall >= 0) throw new TypeError(`bars[${tooSmall}].value is too small relative to the largest value to draw a visible snowball`);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, bars };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSnowball(parameters, measureText, localize);
  return {
    body: React.createElement(SnowballBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
