import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { DoDontBody, layoutDoDont } from "./do-dont-side-cards-check-cross-points.jsx";
export const id = "do-dont-side-cards-check-cross-points";
export const systemInstruction = `Show prescriptive guidance as two independent lists: actions to take marked with checks, and actions to avoid marked with crosses. Give doLabel and dontLabel of 1–24 characters heading the two sides in the request's own terms and language, such as Do and Avoid or Before the meeting and Skip. Give dos and donts, each with two to six specific imperative points of 4–90 characters. Unequal list lengths are valid; never invent counterparts or imply that rows form matched pairs. A donts point describes the action to avoid, without a redundant Don't or Never that would double-negate its heading. Preserve the meaning of supplied prohibitions. Supply qualitative guidance appropriate to the requested topic, grounded in provided facts. Never invent numbers, amounts, percentages, dates, source claims or policy obligations. This is not advantages and disadvantages of a choice, a product comparison or a process. ${presentationInstruction("that names the guidance")}`;
const points = { type: "array", minItems: 2, maxItems: 6, items: { type: "string", minLength: 4, maxLength: 90 } };
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, doLabel: { type: "string", minLength: 1, maxLength: 24 }, dontLabel: { type: "string", minLength: 1, maxLength: 24 }, dos: points, donts: points }, required: ["doLabel", "dontLabel", "dos", "donts"] };
export const options = { ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "finish", "typography", "spacing", "iconShape", "iconSize", "iconPaint", "iconShell"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])) };
export function validate(value) {
  requireObject(value, "parameters");
  const result = { ...presentationText(value) };
  for (const field of ["doLabel", "dontLabel"]) result[field] = requiredText(value[field], field, { max: 24 });
  for (const field of ["dos", "donts"]) { requireList(value[field], field, { min: 2, max: 6, noun: "points" }); result[field] = value[field].map((point, index) => requiredText(point, `${field}[${index}]`, { min: 4, max: 90 })); }
  return result;
}
export function render(parameters, { measureText, options }) { const layout = layoutDoDont(parameters, measureText, options); return { body: React.createElement(DoDontBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } }; }
export default { id, systemInstruction, responseSchema, options, validate, render };
