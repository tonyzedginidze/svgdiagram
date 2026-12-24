import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, PILL, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { CylinderJumpsBody, changeFormatter, changeText, layoutCylinderJumps } from "./chart-cylinder-bounce-jumps.jsx";

export const id = "chart-cylinder-bounce-jumps";
const LIMITS = Object.freeze({ bars: { min: 3, max: 6 }, label: 16, prefix: 3, suffix: 8 });

export const systemInstruction = `Show three to six supplied positive amounts of one measure over consecutive periods as projected cylinders standing in one row on a shared plinth, each cylinder's height exactly proportional to its amount from a common zero, with an arc leaping from each cylinder's top to the next one's carrying the change between them, absolute and as a percentage of the earlier amount; the last arc ends in an arrowhead. Suits annual recurring revenue by year, subscribers or active users by quarter, store count by year, funds under management or production volume over periods. Give bars in time order, each with a distinct label of 1–${LIMITS.label} characters naming its period, such as 2024, Q3 or FY25, and a value above zero. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude, such as M, k or users. The diagram derives every change and percentage from the values. Never invent values, periods, changes, percentages or units. ${presentationInstruction("that names the measure and periods")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "value"] },
    },
  },
  required: ["bars"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validBar(bar, index) {
  const field = `bars[${index}]`;
  requireObject(bar, field);
  requireKnownFields(bar, field, barProperties);
  const value = requiredNumber(bar.value, `${field}.value`, { min: 0 });
  if (value === 0) throw new TypeError(`${field}.value must be more than zero, or the change from it has no percentage`);
  return { label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "period labels");
  const format = changeFormatter(bars, { prefix, suffix });
  bars.slice(1).forEach((bar, index) => {
    const change = changeText(bars[index].value, bar.value, format);
    if (change.length > PILL.maxLength) throw new TypeError(`The change into bars[${index + 1}] reads "${change}", longer than ${PILL.maxLength} characters; use a shorter suffix or a larger magnitude`);
  });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bars };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCylinderJumps(chart, measureText, options, localize);
  return { body: React.createElement(CylinderJumpsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
