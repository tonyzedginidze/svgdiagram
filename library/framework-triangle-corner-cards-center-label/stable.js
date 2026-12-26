import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredText, requiredIcon, labelComparisonKey, optionalText } from "svgdiagram-ai/kit";
import { TriangleBody, layoutTriangle } from "./framework-triangle-corner-cards-center-label.jsx";

export const id = "framework-triangle-corner-cards-center-label";
const LIMITS = Object.freeze({ center: 32, title: 32, description: 80 });
export const systemInstruction = `Show three related concepts as the corners of a triangle around one shared subject: project constraints, interdependent principles, or dimensions such as people, process and technology. Center names the shared subject in at most 32 characters. Give exactly three poles, in reading order: top, lower left, lower right. Each pole has a title up to 32 characters, an optional specific description up to 80 characters, and an icon. Descriptions may be independently omitted. The corners are peers, never a hierarchy, ranked list, sequence, numeric position or measured share. Preserve supplied relationships and explain concepts using the request's facts and your own knowledge. Never invent numbers, amounts, percentages or dates. Use a fitting Tabler icon, such as tabler:users, tabler:settings or tabler:bulb; named products use their thesvg-color logo and its -light variant when available. ${presentationInstruction("that names the three-way framework")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    poles: { type: "array", minItems: 3, maxItems: 3, items: {
      type: "object", properties: {
        title: { type: "string", minLength: 1, maxLength: LIMITS.title },
        description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        icon: { type: "string", minLength: 1, maxLength: 64 },
      }, required: ["title", "icon"],
    } },
  }, required: ["center", "poles"],
};
export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.poles, "poles", { min: 3, max: 3, noun: "poles" });
  const poles = value.poles.map((pole, index) => {
    const field = `poles[${index}]`;
    requireObject(pole, field);
    const description = optionalText(pole.description, `${field}.description`, { max: LIMITS.description });
    return { title: requiredText(pole.title, `${field}.title`, { max: LIMITS.title }), ...(description !== undefined && { description }), icon: requiredIcon(pole.icon, `${field}.icon`) };
  });
  if (new Set(poles.map(pole => labelComparisonKey(pole.title))).size !== 3) throw new TypeError("poles must name three distinct concepts");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: LIMITS.center }), poles };
}
export function render({ title, subtext, center, poles }, { measureText, options }) {
  const layout = layoutTriangle(poles, center, measureText, options);
  return { body: React.createElement(TriangleBody, { layout, poles, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
