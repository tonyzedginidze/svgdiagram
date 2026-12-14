import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireChoice, requireDistinctText } from "svgdiagram-ai/kit";
import { BlueprintBody, layoutBlueprint } from "./journey-service-blueprint-linked-visibility-bays.jsx";

export const id = "journey-service-blueprint-linked-visibility-bays";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const roles = ["action", "frontstage", "backstage"];
const laneProperties = { id: { type: "string", enum: roles }, title: text(24) };
const stageProperties = { title: text(20), action: text(32), frontstage: text(40), backstage: text(40) };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES, label: text(28),
  lanes: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties: laneProperties, required: ["id", "title"] } },
  stages: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties: stageProperties, required: Object.keys(stageProperties) } },
}, required: ["label", "lanes", "stages"] };
export const systemInstruction = "Show a compact service blueprint with a chronological customer journey, the service activity visible to the customer, and the activity behind the scenes that enables it. Useful for an appointment service, a delivery experience or student enrolment. Supply exactly three lanes in this order: ids action, frontstage and backstage, each with a translated title up to 24 characters. Supply label up to 28 naming the line of visibility in the request's language. Supply three to four chronological stages, each with title up to 20, action up to 32, frontstage up to 40 and backstage up to 40. Each stage's backstage activity supports its frontstage activity, and each frontstage activity responds to its customer action. Retain these exact correspondences and only use supplied or explicitly proposed activities. Identify an illustrative or proposed blueprint visibly. Do not invent customer observations, research evidence, approvals, dates or metrics. " + presentationInstruction("that names the service experience");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const lanes = requireList(value.lanes, "lanes", { min: 3, max: 3 }).map((lane, index) => { const field = `lanes[${index}]`; requireKnownFields(lane, field, laneProperties); const id = requireChoice(lane.id, `${field}.id`, roles); if (id !== roles[index]) throw new TypeError("Lanes must preserve action, frontstage, backstage order"); return { id, title: requiredText(lane.title, `${field}.title`, { max: 24 }) }; });
  requireDistinctText(lanes.map(({ title }) => title), "Lane titles");
  const stages = requireList(value.stages, "stages", { min: 3, max: 4 }).map((stage, index) => { const field = `stages[${index}]`; requireKnownFields(stage, field, stageProperties); return Object.fromEntries(Object.entries(stageProperties).map(([key, schema]) => [key, requiredText(stage[key], `${field}.${key}`, { max: schema.maxLength })])); });
  requireDistinctText(stages.map(({ title }) => title), "Stage titles");
  return { ...presentationText(value), lanes, label: requiredText(value.label, "label", { max: 28 }), stages };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutBlueprint(parameters, measureText, options);
  return { body: React.createElement(BlueprintBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
