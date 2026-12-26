import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, labelComparisonKey, optionalText, optionalUnit, requireKnownFields, presentationInstruction, presentationText, requireList, requireObject, requiredExactText,
  requirePercentageTotal, sumAmounts,
} from "svgdiagram-ai/kit";
import { BarOfPieBody, layoutBarOfPie } from "./chart-donut-broken-out-slice-linked-breakdown-bar.jsx";

export const id = "chart-donut-broken-out-slice-linked-breakdown-bar";
const LIMITS = Object.freeze({ segments: { min: 3, max: 6 }, breakdown: { min: 2, max: 6 }, label: 28, prefix: 3, suffix: 12, totalLabel: 16 });

export const systemInstruction = `Show one whole split into three to six supplied positive parts as a donut, with one of those parts broken out: its slice slides toward a stacked bar beside the donut that splits only that part into two to six supplied sub-parts, linked by two lines. Use for revenue by region with one region by country, a budget with one department by line item, or time spent with one activity broken down. Give segments in the supplied order with distinct labels of 1–${LIMITS.label} characters and a finite numeric value above zero, all in one common quantity and unit. Give breakdownOf as the exact label of the segment being broken out; it must be less than half of the whole. Give breakdown as its two to six sub-parts with distinct labels of 1–${LIMITS.label} characters and values above zero that add up exactly to that segment's value. Preserve supplied order and values exactly; never invent quantities, round source numbers, reorder parts or add an Other category to make sums match. Optional prefix of 1–${LIMITS.prefix} characters is the supplied common currency marker; optional suffix of 1–${LIMITS.suffix} characters is the common unit or magnitude. Optional totalLabel of 1–${LIMITS.totalLabel} characters names the sum and shows it in the hole: give it only for amounts that add up meaningfully, such as money or counts. When the values are percentages of the whole that total exactly 100, give the suffix % and no totalLabel. Omit any unspecified content field. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the whole")}`;

const partSchema = {
  type: "object",
  additionalProperties: false,
  properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number", exclusiveMinimum: 0 } },
  required: ["label", "value"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    segments: { type: "array", minItems: LIMITS.segments.min, maxItems: LIMITS.segments.max, items: partSchema },
    breakdownOf: { type: "string", minLength: 1, maxLength: LIMITS.label },
    breakdown: { type: "array", minItems: LIMITS.breakdown.min, maxItems: LIMITS.breakdown.max, items: partSchema },
  },
  required: ["segments", "breakdownOf", "breakdown"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validParts(list, field, limits, noun) {
  requireList(list, field, { ...limits, noun });
  const labels = new Set();
  return list.map((part, index) => {
    const where = `${field}[${index}]`;
    requireObject(part, where);
    requireKnownFields(part, where, partSchema.properties);
    const label = requiredExactText(part.label, `${where}.label`, { max: LIMITS.label });
    const labelKey = labelComparisonKey(label);
    if (labels.has(labelKey)) throw new TypeError(`${where}.label repeats the name "${label}"`);
    labels.add(labelKey);
    if (!Number.isFinite(part.value) || part.value <= 0) throw new TypeError(`${where}.value must be a finite number above zero`);
    return { label, value: part.value };
  });
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = validParts(value.segments, "segments", LIMITS.segments, "positive parts of the whole");
  const breakdownOf = requiredExactText(value.breakdownOf, "breakdownOf", { max: LIMITS.label });
  const focus = segments.find((segment) => segment.label === breakdownOf);
  if (!focus) throw new TypeError(`breakdownOf must be the exact label of one segment; "${breakdownOf}" is not one of ${segments.map((segment) => `"${segment.label}"`).join(", ")}`);
  const breakdown = validParts(value.breakdown, "breakdown", LIMITS.breakdown, `sub-parts of ${breakdownOf}`);
  if (!equalAmountSums(breakdown.map((part) => part.value), [focus.value])) {
    throw new TypeError(`breakdown values must add up exactly to ${breakdownOf}'s value ${focus.value}; they add up to ${sumAmounts(breakdown.map((part) => part.value))}`);
  }
  const fields = {};
  for (const key of ["prefix", "suffix", "totalLabel"]) {
    const text = (key === "totalLabel" ? optionalText : optionalUnit)(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  const total = sumAmounts(segments.map((segment) => segment.value));
  if (!Number.isFinite(total)) throw new TypeError("segments total must be finite; give every part in a common larger unit or magnitude");
  if (!(focus.value * 2 < total)) throw new TypeError(`${breakdownOf} must be less than half of the whole to break out beside the donut; choose a smaller segment`);
  if (fields.suffix === "%") {
    requirePercentageTotal(segments.map((segment) => segment.value), "percentage segments");
    if (fields.totalLabel !== undefined) throw new TypeError("percentage segments must omit totalLabel");
    if (fields.prefix !== undefined) throw new TypeError("percentage segments must omit a currency prefix");
  }
  return { ...presentationText(value), ...fields, segments, breakdownOf, breakdown };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBarOfPie(chart, measureText, options, localize);
  return { body: React.createElement(BarOfPieBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
