import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { NumberedPyramidBody, layoutNumberedPyramid } from "./pyramid-numbered-levels-inner-descriptions.jsx";

export const id = "pyramid-numbered-levels-inner-descriptions";
const LIMITS = Object.freeze({ min: 3, max: 6, title: 28, description: 80 });
export const systemInstruction = `Show three to six supplied levels that build upward from a foundation to an apex, such as a maturity model or a learning framework. List levels from the foundation at the base to the apex. The drawing numbers these positions starting at 1 at the base; these labels identify levels, never quantities. The taper is schematic and does not measure population, value or magnitude.
For each level give a title of 1–28 characters and a description of 1–80 characters explaining that level. Keep supplied names, hierarchy and ordering. Knowledge may explain supplied levels, but never invent quantities, dates or rank. Titles must be distinct. Do not recast a time sequence, funnel, comparison or unranked list as a hierarchy. ${presentationInstruction("that names the pyramid")}`;
export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: { type: "array", minItems: LIMITS.min, maxItems: LIMITS.max, items: { type: "object", properties: {
      title: { type: "string", minLength: 1, maxLength: LIMITS.title },
      description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    }, required: ["title", "description"] } },
  }, required: ["levels"],
};
export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon"))),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.levels, "levels", { min: LIMITS.min, max: LIMITS.max, noun: "levels" });
  const levels = value.levels.map((level, index) => {
    const field = `levels[${index}]`;
    requireObject(level, field);
    return { title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }), description: requiredText(level.description, `${field}.description`, { max: LIMITS.description }) };
  });
  if (new Set(levels.map(level => labelComparisonKey(level.title))).size !== levels.length) throw new TypeError("Level titles must be distinct");
  return { ...presentationText(value), levels };
}
export function render({ title, subtext, levels }, { measureText, options, label }) {
  const layout = layoutNumberedPyramid(levels, measureText, options, label);
  return { body: React.createElement(NumberedPyramidBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
