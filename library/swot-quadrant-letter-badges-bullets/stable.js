import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, SWOT_PARTS, presentationInstruction, presentationText, requireObject, swotSchema, validateSwot } from "svgdiagram-ai/kit";
import { SwotBody, layoutSwot } from "./swot-quadrant-letter-badges-bullets.jsx";

export const id = "swot-quadrant-letter-badges-bullets";
const pointMax = 80;
export const systemInstruction = `Show one subject's SWOT analysis in four quadrants: strengths and weaknesses above opportunities and threats. Strengths and weaknesses describe internal capabilities or limitations; opportunities and threats describe external conditions. Give two to six specific points of 1–80 characters for each required part, preserving supplied point order. Use supplied facts and established knowledge for qualitative explanation. Never invent quantities, percentages, dates or people. Do not recast an arbitrary four-part list or a comparison as SWOT.
Optional labels translate the four SWOT names, each 1–20 characters, for all four parts or none. Keep translated labels distinct. Omit labels for the built-in names in the diagram language. Each badge uses the first letter of its displayed label. ${presentationInstruction("that names the subject")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, ...swotSchema({ pointMax }) }, required: SWOT_PARTS.map(part => part.key) };
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters");
  return { ...presentationText(value), ...validateSwot(value, { pointMax }) };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const parts = SWOT_PARTS.map(part => ({ ...part, label: parameters[part.key].label ?? localize(part.label), points: parameters[part.key].points }));
  const layout = layoutSwot(parts, measureText, options);
  return { body: React.createElement(SwotBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
