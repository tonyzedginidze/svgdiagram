import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireList,
  requireObject,
  requiredText,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { LollipopBody, layoutLollipop } from "./chart-lollipop-shared-axis-end-values.jsx";

export const id = "chart-lollipop-shared-axis-end-values";

const LIMITS = Object.freeze({
  bars: { min: 3, max: 10 },
  label: 32,
  prefix: 3,
  suffix: 12,
});

export const systemInstruction = `Compare three to ten supplied numeric values of the same measure across named categories as horizontal lollipops (thin stems extending from an explicit zero baseline on a shared numeric axis to endpoint markers) in the supplied order. Keep the supplied order and values exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Zero is valid, and signed (negative) values are valid: negative stems extend left from the zero baseline, positive stems extend right. Value labels are displayed outside the endpoint markers. Give bars with labels of 1–${LIMITS.label} characters and finite numeric values. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Normalize supplied mixed magnitudes to one common magnitude without changing their values, only when the conversion is explicit and unambiguous. Never invent numbers, percentages, amounts or dates. Tiny positive or negative values may have imperceptible stems; preserve their exact labels. ${presentationInstruction("that names the measure")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          value: { type: "number" },
        },
        required: ["label", "value"],
      },
    },
  },
  required: ["bars"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const bars = value.bars.map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    if (!Number.isFinite(bar.value)) throw new TypeError(`${field}.value must be a finite number`);
    return {
      label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }),
      value: bar.value,
    };
  });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bars };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLollipop(chart, measureText, options, localize);
  return {
    body: React.createElement(LollipopBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
