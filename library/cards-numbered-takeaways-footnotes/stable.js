import React from "react";
import { DESIGN_STYLE_OPTIONS, GRID_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { TakeawayCardsBody, layoutTakeawayCards } from "./cards-numbered-takeaways-footnotes.jsx";
export const id = "cards-numbered-takeaways-footnotes";
export const systemInstruction = `Show three to six parallel takeaways or principles, each with a distinct title of 1–36 characters and an explanation of 1–120 characters. Preserve supplied order. The renderer adds structural labels 01 through the count to identify reading position, not quantity, rank, priority or process dependencies. Use supplied facts and established qualitative knowledge for explanations; never invent numbers, dates, people or source claims. Each takeaway may independently include a supplied footnote of 1–20 characters as a short contextual label. Preserve supplied footnotes exactly; omit absent ones. Do not infer durations, owners, categories or citations to fill missing notes. ${presentationInstruction("that names the takeaways")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, takeaways: { type: "array", minItems: 3, maxItems: 6, items: { type: "object", properties: { title: { type: "string", minLength: 1, maxLength: 36 }, description: { type: "string", minLength: 1, maxLength: 120 }, footnote: { type: "string", minLength: 1, maxLength: 20 } }, required: ["title", "description"] } } }, required: ["takeaways"] };
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([key]) => !key.startsWith("icon"))), ...GRID_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.takeaways, "takeaways", { min: 3, max: 6, noun: "takeaways" });
  const titles = new Set();
  const takeaways = Array.from(value.takeaways, (takeaway, index) => {
    const field = `takeaways[${index}]`;
    requireObject(takeaway, field);
    const title = requiredText(takeaway.title, `${field}.title`, { max: 36 });
    const description = requiredText(takeaway.description, `${field}.description`, { max: 120 });
    const footnote = optionalText(takeaway.footnote, `${field}.footnote`, { max: 20 });
    const titleKey = labelComparisonKey(title);
    if (titles.has(titleKey)) throw new TypeError("Takeaway titles must be distinct");
    titles.add(titleKey);
    return { title, description, ...(footnote !== undefined && { footnote }) };
  });
  return { ...presentationText(value), takeaways };
}
export function render({ title, subtext, takeaways }, { measureText, options }) {
  const layout = layoutTakeawayCards(takeaways, measureText, options);
  return { body: React.createElement(TakeawayCardsBody, { takeaways, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
