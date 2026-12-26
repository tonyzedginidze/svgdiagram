import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { BigNumbersBody, layoutBigNumbers } from "./stats-divided-row-big-numbers.jsx";
export const id = "stats-divided-row-big-numbers";
export const systemInstruction = `Show two to four supplied standout figures in a divided row. Each metric has a distinct title of 1–32 characters and a supplied display value of 1–10 characters containing a digit, such as 4M, 120+, 99.99%, #1 or $2.1B. Preserve values exactly, including punctuation, units, currency and qualifiers. Never invent numbers, infer units, convert, round or calculate new figures. Optional descriptions of 1–80 characters contain supplied context. Omit unavailable descriptions. These are individual text callouts, not a chart of a trend, a calculated breakdown or a process. ${presentationInstruction("that names the figures")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, metrics: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", properties: { value: { type: "string", minLength: 1, maxLength: 10, pattern: "[0-9]" }, title: { type: "string", minLength: 1, maxLength: 32 }, description: { type: "string", minLength: 1, maxLength: 80 } }, required: ["value", "title"] } } }, required: ["metrics"] };
export const options = { ...Object.fromEntries(["typography", "spacing", "alignment", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.metrics, "metrics", { min: 2, max: 4, noun: "metrics" });
  const titles = new Set();
  const metrics = Array.from(value.metrics, (metric, index) => {
    const field = `metrics[${index}]`;
    requireObject(metric, field);
    const display = requiredText(metric.value, `${field}.value`, { max: 10 });
    if (!/[0-9]/.test(display)) throw new TypeError(`${field}.value must contain a supplied numeric figure`);
    const title = requiredText(metric.title, `${field}.title`, { max: 32 });
    const titleKey = labelComparisonKey(title);
    if (titles.has(titleKey)) throw new TypeError("Metric titles must be distinct");
    titles.add(titleKey);
    const description = optionalText(metric.description, `${field}.description`, { max: 80 });
    return { value: display, title, ...(description !== undefined && { description }) };
  });
  return { ...presentationText(value), metrics };
}
export function render({ title, subtext, metrics }, { measureText, options }) {
  const layout = layoutBigNumbers(metrics, measureText, options);
  return { body: React.createElement(BigNumbersBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
