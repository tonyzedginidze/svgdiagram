import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText, requirePercentageTotal, sumAmounts } from "svgdiagram-ai/kit";
import { DonutBody, layoutDonut } from "./chart-donut-center-total-side-legend.jsx";

export const id = "chart-donut-center-total-side-legend";
const LIMITS = Object.freeze({ segments: { min: 2, max: 6 }, label: 28, prefix: 3, suffix: 12, totalLabel: 16 });

export const systemInstruction = `Show one whole split into two to six supplied positive parts as a donut, in the supplied order, clockwise from the top, with a legend beside it. Use for a budget by category, revenue by source, traffic by channel or a complete distribution. Give segments with distinct labels of 1–${LIMITS.label} characters and a finite numeric value above zero, all in one common quantity and unit. Preserve supplied order and values exactly; never invent quantities, round source numbers, reorder parts or add an Other category. Optional prefix of 1–${LIMITS.prefix} characters is the supplied common currency marker; optional suffix of 1–${LIMITS.suffix} characters is the common unit or magnitude. Optional totalLabel of 1–${LIMITS.totalLabel} characters names the sum and shows it in the hole: give it only for amounts that add up meaningfully, such as money or counts. When the values are percentages that total exactly 100, give the suffix % and no totalLabel. Unrelated rates, partial percentage totals and mixed quantities are not one whole. Omit any unspecified content field. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the whole")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    segments: {
      type: "array",
      minItems: LIMITS.segments.min,
      maxItems: LIMITS.segments.max,
      items: { type: "object", properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "number", exclusiveMinimum: 0 } }, required: ["label", "value"] },
    },
  },
  required: ["segments"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.segments, "segments", { ...LIMITS.segments, noun: "positive parts" });
  const labels = new Set();
  const segments = value.segments.map((segment, index) => {
    const field = `segments[${index}]`;
    requireObject(segment, field);
    const label = requiredText(segment.label, `${field}.label`, { max: LIMITS.label });
    const labelKey = labelComparisonKey(label);
    if (labels.has(labelKey)) throw new TypeError(`${field}.label repeats the part name "${label}"`);
    labels.add(labelKey);
    if (!Number.isFinite(segment.value) || segment.value <= 0) throw new TypeError(`${field}.value must be a finite number above zero`);
    return { label, value: segment.value };
  });
  const fields = {};
  for (const key of ["prefix", "suffix", "totalLabel"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  const total = sumAmounts(segments.map((segment) => segment.value));
  if (!Number.isFinite(total)) throw new TypeError("segments total must be finite; give every part in a common larger unit or magnitude");
  if (fields.suffix === "%") {
    requirePercentageTotal(segments.map(segment => segment.value), "percentage segments");
    if (fields.totalLabel !== undefined) throw new TypeError("percentage segments must omit totalLabel");
    if (fields.prefix !== undefined) throw new TypeError("percentage segments must omit a currency prefix");
  }
  return { ...presentationText(value), ...fields, segments };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDonut(chart, measureText, options, localize);
  return { body: React.createElement(DonutBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
