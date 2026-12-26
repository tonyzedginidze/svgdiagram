import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { RingsBody, layoutRings } from "./stats-progress-rings-percentages.jsx";

export const id = "stats-progress-rings-percentages";
export const systemInstruction = `Show two to four independent supplied percentages, each out of 100, as progress rings. Use for completion, adoption, satisfaction or capacity rates. Give each metric its supplied numeric value from 0 to 100, a distinct title of 1–28 characters and an optional description of 1–64 characters containing supplied context. Preserve decimal precision. Never invent percentages, infer targets, convert counts or normalize values. Independent percentages need not sum to 100; coincidental totals of 100 are valid. Do not recast a breakdown of one whole, a time series or a process as independent rates. Omit unavailable descriptions. ${presentationInstruction("that names the metrics")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, metrics: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", properties: { value: { type: "number", minimum: 0, maximum: 100 }, title: { type: "string", minLength: 1, maxLength: 28 }, description: { type: "string", minLength: 1, maxLength: 64 } }, required: ["value", "title"] } } }, required: ["metrics"] };
export const options = { ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.metrics, "metrics", { min: 2, max: 4, noun: "metrics" });
  const titles = new Set();
  const metrics = Array.from(value.metrics, (metric, index) => {
    const field = `metrics[${index}]`;
    requireObject(metric, field);
    if (!Number.isFinite(metric.value) || metric.value < 0 || metric.value > 100) throw new TypeError(`${field}.value must be a finite percentage from 0 to 100`);
    const title = requiredText(metric.title, `${field}.title`, { max: 28 });
    const titleKey = labelComparisonKey(title);
    if (titles.has(titleKey)) throw new TypeError("Metric titles must be distinct");
    titles.add(titleKey);
    const description = optionalText(metric.description, `${field}.description`, { max: 64 });
    return { value: metric.value, title, ...(description !== undefined && { description }) };
  });
  return { ...presentationText(value), metrics };
}
export function render({ title, subtext, metrics }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRings(metrics, measureText, options, localize);
  return { body: React.createElement(RingsBody, { metrics, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
