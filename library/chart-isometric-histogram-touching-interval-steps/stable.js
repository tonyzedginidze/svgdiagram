import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import {
  HistogramStepsBody,
  layoutHistogramSteps,
} from "./chart-isometric-histogram-touching-interval-steps.jsx";

export const id = "chart-isometric-histogram-touching-interval-steps";

const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const binProperties = {
  start: { type: "number" },
  end: { type: "number" },
  count: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: text(32),
    prefix: text(3),
    suffix: text(12),
    bins: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: binProperties,
        required: ["start", "end", "count"],
      },
    },
  },
  required: ["label", "bins"],
};

export const systemInstruction = `Show three to five supplied contiguous equal-width numeric intervals as one joined stepped histogram solid. Suitable for fulfillment-time, order-value or employee-tenure distributions. Give label of 1–32 characters naming the measured variable, optional prefix of 1–3 and suffix of 1–12 for its supplied common unit, then bins in ascending numeric order. Every bin has finite start and end with start less than end, and a supplied nonnegative safe integer count. Adjacent bins must share the exact same boundary and all original interval widths must be exactly equal, positive and finite. Front widths encode those intervals, the front top edge encodes count height from one zero, and uniform depth carries no data. Preserve every interval and count, including zero bins and all-zero distributions. Never rebin data, infer endpoint inclusion, assign raw samples to bins or invent counts, boundaries, units, dates or percentages. ${presentationInstruction("that names the supplied distribution")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Stepped solid", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  const source = requireList(value.bins, "bins", { min: 3, max: 5, noun: "equal intervals" });
  const bins = source.map((bin, index) => {
    const field = `bins[${index}]`;
    requireKnownFields(bin, field, binProperties);
    const start = requiredNumber(bin.start, `${field}.start`);
    const end = requiredNumber(bin.end, `${field}.end`);
    if (start >= end) throw new TypeError(`${field} needs finite start less than end`);
    if (index && start !== source[index - 1].end) {
      throw new TypeError(`${field}.start must exactly equal the previous supplied end`);
    }
    const width = sumAmounts([end, -start]);
    if (!Number.isFinite(width) || width <= 0) throw new TypeError(`${field} needs a positive finite interval width`);
    if (!equalAmountSums([end, -start], [source[0].end, -source[0].start])) {
      throw new TypeError(`${field} has a different original interval width; preserve the supplied bins without rebinning`);
    }
    return { start, end,
      count: requiredNumber(bin.count, `${field}.count`, { min: 0, max: Number.MAX_SAFE_INTEGER, integer: true }) };
  });
  return {
    ...presentationText(value),
    label: requiredText(value.label, "label", { max: 32 }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    bins,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHistogramSteps(parameters, measureText, options, localize);
  return {
    body: React.createElement(HistogramStepsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
