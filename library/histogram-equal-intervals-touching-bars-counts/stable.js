import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, presentationInstruction, presentationText, requireList, requireObject, requiredText, sumAmounts, optionalUnit } from "svgdiagram-ai/kit";
import { HistogramBody, layoutHistogram } from "./histogram-equal-intervals-touching-bars-counts.jsx";

export const id = "histogram-equal-intervals-touching-bars-counts";
const LIMITS = Object.freeze({ bins: { min: 3, max: 10 }, label: 32, prefix: 3, suffix: 12, count: Number.MAX_SAFE_INTEGER });

export const systemInstruction = `Show a supplied distribution as three to ten contiguous, equal-width numeric intervals with touching bars whose heights show counts. Give label (1–32 characters) naming the measured variable, optional prefix (1–3 characters) and suffix (1–12 characters) for its common unit or magnitude, then bins in ascending numeric order. Each bin has finite numeric start and end boundaries and a supplied integer count from zero through ${LIMITS.count}. Each end exceeds its start; adjacent bins share an exact boundary, and all bins have the same positive finite width. Preserve the supplied boundaries and counts, including zero bins. Do not convert unequal intervals to equal ones, omit intervals, infer counts from a topic, infer endpoint inclusion, or assign individual raw samples to bins. Optional units describe the measured variable, not the counts. Never invent numbers, amounts, percentages or dates. ${presentationInstruction("that names the supplied distribution")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bins: {
      type: "array", minItems: LIMITS.bins.min, maxItems: LIMITS.bins.max,
      items: { type: "object", properties: { start: { type: "number" }, end: { type: "number" }, count: { type: "integer", minimum: 0, maximum: LIMITS.count } }, required: ["start", "end", "count"] },
    },
  },
  required: ["label", "bins"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const label = requiredText(value.label, "label", { max: LIMITS.label });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  requireList(value.bins, "bins", { ...LIMITS.bins, noun: "intervals" });
  const bins = value.bins.map((bin, index) => {
    const field = `bins[${index}]`;
    requireObject(bin, field);
    if (!Number.isFinite(bin.start) || !Number.isFinite(bin.end) || bin.start >= bin.end) throw new TypeError(`${field} needs finite start < end boundaries`);
    if (!Number.isSafeInteger(bin.count) || bin.count < 0) throw new TypeError(`${field}.count must be a nonnegative safe integer`);
    if (index && bin.start !== value.bins[index - 1].end) throw new TypeError(`${field}.start must equal the previous end; preserve every supplied interval`);
    const width = sumAmounts([bin.end, -bin.start]);
    if (!Number.isFinite(width) || width <= 0) throw new TypeError(`${field} needs a positive finite interval width`);
    if (!equalAmountSums([bin.end, -bin.start], [value.bins[0].end, -value.bins[0].start])) throw new TypeError(`${field} has a different width; this count-height histogram requires equal intervals and must not rebin the data`);
    return { start: bin.start, end: bin.end, count: bin.count };
  });
  return { ...presentationText(value), label, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bins };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHistogram(chart, measureText, options, localize);
  return { body: React.createElement(HistogramBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
