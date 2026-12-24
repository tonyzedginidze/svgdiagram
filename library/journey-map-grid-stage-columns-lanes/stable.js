import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { JourneyMapBody, layoutJourneyMap } from "./journey-map-grid-stage-columns-lanes.jsx";

export const id = "journey-map-grid-stage-columns-lanes";
export const systemInstruction = `Show a customer or user journey as a grid with three to five supplied chronological stages as columns and observed perspectives as rows. Use for a UX research summary, service design map or onboarding review. Give stages in their supplied order. Each stage has a title of up to 24 characters, one icon id, and an action describing what the customer does in up to 90 characters. Independently include thought (what the customer thinks), painPoint (a supplied frustration or obstacle), and opportunity (a supplied improvement idea), each up to 90 characters, only where the request supplies that perspective. Omit missing perspectives; the drawing marks missing cells and omits wholly absent rows. Preserve each observation's stage membership. Do not invent thoughts, pain points, opportunities, positive or negative assessments, research claims, numbers, dates or commitments. ${presentationInstruction("that names the journey")}
Icons: use a fitting Tabler icon such as tabler:search, tabler:settings or tabler:shopping-cart. For a named product, company or technology use its thesvg-color logo, choosing the -light variant when both light and dark variants exist, such as thesvg-color:github-light.`;
const cellText = { type: "string", minLength: 1, maxLength: 90 };
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 3, maxItems: 5, items: {
      type: "object", properties: {
        title: { type: "string", minLength: 1, maxLength: 24 },
        icon: { type: "string", minLength: 1, maxLength: 64 },
        action: cellText, thought: cellText, painPoint: cellText, opportunity: cellText,
      }, required: ["title", "icon", "action"],
    } },
  }, required: ["stages"],
};
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  const result = {
    title: requiredText(stage.title, `${field}.title`, { max: 24 }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
    action: requiredText(stage.action, `${field}.action`, { max: 90 }),
  };
  for (const key of ["thought", "painPoint", "opportunity"]) {
    const value = optionalText(stage[key], `${field}.${key}`, { max: 90 });
    if (value !== undefined) result[key] = value;
  }
  return result;
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: 3, max: 5, noun: "stages" });
  return { ...presentationText(value), stages: value.stages.map(validStage) };
}
export function render({ title, subtext, stages }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJourneyMap(stages, measureText, options, localize);
  return { body: React.createElement(JourneyMapBody, { stages, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
