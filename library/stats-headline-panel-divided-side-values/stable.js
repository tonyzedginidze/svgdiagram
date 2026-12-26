import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { HeadlineStatsBody, layoutHeadlineStats } from "./stats-headline-panel-divided-side-values.jsx";

export const id = "stats-headline-panel-divided-side-values";
const LIMITS = Object.freeze({ label: 40, value: 24, description: 120 });
export const systemInstruction = `Show one explicitly supplied headline metric beside two to four supporting metrics. The headline designation establishes hierarchy; never choose it by comparing numbers with unrelated units. Preserve every supplied numeric display string, sign, currency, unit and supporting order. Labels are distinct, 1 to 40 characters; values are 1 to 24 characters and contain a decimal digit. They are displayed text, never quantities for plotting. Headline description is independently optional, 1 to 120 characters, and comes only from supplied information. Never infer growth, best-year claims or comparisons. Omit an unspecified description. ${presentationInstruction("that names the metric set")}`;
const metricProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, value: { type: "string", minLength: 1, maxLength: LIMITS.value, pattern: "[0-9]" } };
export const responseSchema = { type: "object", properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  headline: { type: "object", properties: { ...metricProperties, description: { type: "string", minLength: 1, maxLength: LIMITS.description } }, required: ["label", "value"] },
  stats: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", properties: metricProperties, required: ["label", "value"] } },
}, required: ["headline", "stats"] };
export const options = Object.fromEntries(Object.entries({ ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } }).filter(([name]) => !name.startsWith("icon")));
function validMetric(metric, field, names) {
  requireObject(metric, field);
  const label = requiredText(metric.label, `${field}.label`, { max: LIMITS.label });
  const labelKey = labelComparisonKey(label);
  if (names.has(labelKey)) throw new TypeError(`${field}.label repeats a metric label`);
  names.add(labelKey);
  const value = requiredText(metric.value, `${field}.value`, { max: LIMITS.value });
  if (!/[0-9]/.test(value)) throw new TypeError(`${field}.value must contain a supplied decimal digit`);
  return { label, value };
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stats, "stats", { min: 2, max: 4, noun: "supporting metrics" });
  const names = new Set(), headline = validMetric(value.headline, "headline", names);
  const description = optionalText(value.headline.description, "headline.description", { max: LIMITS.description });
  if (description !== undefined) headline.description = description;
  const stats = Array.from(value.stats, (stat, index) => validMetric(stat, `stats[${index}]`, names));
  return { ...presentationText(value), headline, stats };
}
export function render({ title, subtext, headline, stats }, { measureText, options }) {
  const layout = layoutHeadlineStats(headline, stats, measureText, options);
  return { body: React.createElement(HeadlineStatsBody, { headline, stats, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
