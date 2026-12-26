import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { InvertedPyramidBody, layoutInvertedPyramid } from "./pyramid-inverted-labeled-levels-left-callouts.jsx";

export const id = "pyramid-inverted-labeled-levels-left-callouts";
const LIMITS = Object.freeze({ min: 3, max: 6, title: 28, description: 100 });
export const systemInstruction = `Show three to six supplied levels of an inverted pyramid, preserving their exact top-to-bottom hierarchy. The widest level is at the top and the narrowest at the bottom. Describe this hierarchy as ranked only when the request explicitly supplies rank. The taper is schematic and does not measure population, value or magnitude.
For each level give a distinct title of 1–28 characters and a required description of 1–100 characters explaining that level. Titles appear inside the bands; explanations sit beside them. Keep supplied names, hierarchy and ordering. Knowledge may explain supplied levels, but never invent quantities, dates or priority. Do not recast a time sequence, funnel or unranked list as a hierarchy. ${presentationInstruction("that names the pyramid")}`;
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
  ...LINE_STYLE_OPTIONS,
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
  const layout = layoutInvertedPyramid(levels, measureText, options, label);
  return { body: React.createElement(InvertedPyramidBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
