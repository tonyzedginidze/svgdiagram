import React from "react";
import { DESIGN_STYLE_OPTIONS, FEELING_IDS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireChoice, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { JourneyBody, layoutJourney } from "./journey-stage-columns-touchpoints-emotion-curve.jsx";
export const id = "journey-stage-columns-touchpoints-emotion-curve";
export const systemInstruction = `Show a customer or user journey with three to six supplied chronological stages, their touchpoints and any explicitly supplied feelings. Use for onboarding, buying, service or support journeys. Preserve stage order and each touchpoint's stage membership. Each stage has a title up to 24 characters, one icon id and one to four touchpoints up to 22 characters each. A touchpoint names a supplied channel or interaction. Independently include feeling and feelingLabel together only where that stage has a supplied observation: feeling is very-negative, negative, neutral, positive or very-positive; feelingLabel is the supplied short description up to 16 characters. Feelings are ordinal categories, not numerical scores. Missing feelings remain missing, and the curve only links directly adjacent supplied observations. Never invent feelings, touchpoints, emotional transitions, research claims, numbers, dates or commitments. ${presentationInstruction("that names the journey")}
Icons: use a fitting Tabler icon such as tabler:search, tabler:shopping-cart or tabler:package. Use a thesvg-color logo for a named product, company or technology, choosing the -light variant when both light and dark variants exist, such as thesvg-color:github-light.`;
export const responseSchema = { type: "object", properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  stages: { type: "array", minItems: 3, maxItems: 6, items: { type: "object", properties: {
    title: { type: "string", minLength: 1, maxLength: 24 }, icon: { type: "string", minLength: 1, maxLength: 64 },
    touchpoints: { type: "array", minItems: 1, maxItems: 4, items: { type: "string", minLength: 1, maxLength: 22 } },
    feeling: { type: "string", enum: FEELING_IDS }, feelingLabel: { type: "string", minLength: 1, maxLength: 16 },
  }, required: ["title", "icon", "touchpoints"] } },
}, required: ["stages"] };
export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireList(stage.touchpoints, `${field}.touchpoints`, { min: 1, max: 4, noun: "touchpoints" });
  const label = optionalText(stage.feelingLabel, `${field}.feelingLabel`, { max: 16 });
  if ((stage.feeling === undefined) !== (label === undefined)) throw new TypeError(`${field} needs both feeling and feelingLabel, or neither`);
  if (stage.feeling !== undefined) requireChoice(stage.feeling, `${field}.feeling`, FEELING_IDS);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: 24 }), icon: requiredIcon(stage.icon, `${field}.icon`),
    touchpoints: stage.touchpoints.map((text, i) => requiredText(text, `${field}.touchpoints[${i}]`, { max: 22 })),
    ...(label !== undefined && { feeling: stage.feeling, feelingLabel: label }),
  };
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: 3, max: 6, noun: "stages" });
  return { ...presentationText(value), stages: value.stages.map(validStage) };
}
export function render({ title, subtext, stages }, { measureText, options, label }) {
  const layout = layoutJourney(stages, measureText, options, label);
  return { body: React.createElement(JourneyBody, { stages, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
