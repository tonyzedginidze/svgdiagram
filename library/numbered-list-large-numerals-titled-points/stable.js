import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { NumberedListBody, layoutNumberedList } from "./numbered-list-large-numerals-titled-points.jsx";
export const id = "numbered-list-large-numerals-titled-points";
export const systemInstruction = `Show three to eight ordered points, each with a distinct title of 1 to 48 characters and an independently optional explanation of 1 to 120 characters. Preserve the supplied order; structural labels 01 through the count identify reading position, never rank, quantity, importance or process dependencies. Preserve supplied facts and explanations. When asked for ideas, qualitative explanations may use established knowledge, but never invent numerical, date, source or policy claims. Omit unspecified optional explanations. ${presentationInstruction("that names the ordered points")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, points: { type: "array", minItems: 3, maxItems: 8, items: { type: "object", properties: { title: { type: "string", minLength: 1, maxLength: 48 }, description: { type: "string", minLength: 1, maxLength: 120 } }, required: ["title"] } } }, required: ["points"] };
export const options = { ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters"); requireList(value.points, "points", { min: 3, max: 8, noun: "ordered points" }); const names = new Set();
  const points = Array.from(value.points, (point, index) => {
    const field = `points[${index}]`; requireObject(point, field); const title = requiredText(point.title, `${field}.title`, { max: 48 });
    const titleKey = labelComparisonKey(title);
    if (names.has(titleKey)) throw new TypeError(`${field}.title repeats a point`);
    names.add(titleKey);
    const description = optionalText(point.description, `${field}.description`, { max: 120 });
    return { title, ...(description !== undefined ? { description } : {}) };
  });
  return { ...presentationText(value), points };
}
export function render({ title, subtext, points }, { measureText, options }) {
  const layout = layoutNumberedList(points, measureText, options);
  return { body: React.createElement(NumberedListBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
