import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { BanknoteStacksBody, layoutBanknoteStacks } from "./chart-banknote-stack-columns.jsx";

export const id = "chart-banknote-stack-columns";

const LIMITS = Object.freeze({ bars: { min: 3, max: 6 }, label: 28, description: 64, prefix: 3, suffix: 8, value: 30 });

export const systemInstruction = `Compare a few money amounts as columns of stacked banknote bundles: one bundle for each whole unit of an amount and a thinner bundle for any fraction, so each stack is as tall as its amount, with a key giving the value of one bundle. Use for revenue by region, budget by department, funding by round, savings by initiative, or spend by channel.
Give the supplied currency prefix (up to ${LIMITS.prefix} characters, such as $ or €) and the common magnitude suffix (up to ${LIMITS.suffix} characters, such as M, B or k) when applicable. One bundle is one unit of that magnitude: prefix $ and suffix M make one bundle $1M. When necessary, change magnitude exactly so every amount is at most ${LIMITS.value}.
Give ${LIMITS.bars.min} to ${LIMITS.bars.max} bars in the request's order, each with its supplied label (1 to ${LIMITS.label} characters), a description of 1 to ${LIMITS.description} characters saying specifically what the money covers, and value, the supplied amount in that magnitude as a positive number up to ${LIMITS.value}. Use only supplied amounts; never invent, estimate or round them.
${presentationInstruction("that names what the money is spent on or earned from")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "Amount in units of the stated magnitude; one bundle is drawn per whole unit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    bars: {
      type: "array", minItems: LIMITS.bars.min, maxItems: LIMITS.bars.max,
      items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "description", "value"] },
    },
  },
  required: ["bars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validBar(bar, index) {
  const path = `bars[${index}]`;
  requireKnownFields(bar, path, barProperties);
  const value = requiredNumber(bar.value, `${path}.value`, { min: 0, max: LIMITS.value });
  if (value <= 0) throw new TypeError(`${path}.value must be above 0`);
  return { label: requiredText(bar.label, `${path}.label`, { max: LIMITS.label }), description: requiredText(bar.description, `${path}.description`, { max: LIMITS.description }), value };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bars };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBanknoteStacks(parameters, measureText, options, localize);
  return { body: React.createElement(BanknoteStacksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
