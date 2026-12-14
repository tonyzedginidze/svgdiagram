import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { InterventionSeamsBody, layoutInterventionSeams } from "./comparison-paired-states-intervention-seams.jsx";

export const id = "comparison-paired-states-intervention-seams";
const LIMITS = Object.freeze({ heading: 24, aspect: 24, state: 72, title: 36, rows: { min: 2, max: 4 } });
export const systemInstruction = `Show a proposed change through aligned current conditions, named proposed interventions and corresponding proposed states. Give beforeLabel and afterLabel of 1 to ${LIMITS.heading} characters naming the two states, and center of 1 to ${LIMITS.heading} characters naming the proposed-change column. Give ${LIMITS.rows.min} to ${LIMITS.rows.max} rows in supplied order. Each row owns aspect of 1 to ${LIMITS.aspect} characters, before and after of 1 to ${LIMITS.state} characters each, and title of 1 to ${LIMITS.title} characters naming its proposed intervention. Preserve every row's correspondence. Keep any drawback or uncertainty the request states in that row's proposed state, but never add drawbacks, costs or risks the request does not mention. Interventions are proposed changes, not proof of causation or achieved improvement. Use supplied facts and specific informative wording; never invent amounts, percentages, durations or dates. Identify proposed or fictional examples visibly in subtext. ${presentationInstruction("that names the proposed change")}`;
const textSchema = max => ({ type: "string", minLength: 1, maxLength: max });
const rowProperties = { aspect: textSchema(LIMITS.aspect), before: textSchema(LIMITS.state), title: textSchema(LIMITS.title), after: textSchema(LIMITS.state) };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, beforeLabel: textSchema(LIMITS.heading), center: textSchema(LIMITS.heading), afterLabel: textSchema(LIMITS.heading), rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: { type: "object", additionalProperties: false, properties: rowProperties, required: Object.keys(rowProperties) } } },
  required: ["beforeLabel", "center", "afterLabel", "rows"],
};
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "finish", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.rows, "rows", { ...LIMITS.rows, noun: "paired changes" });
  const rows = value.rows.map((row, index) => {
    const field = `rows[${index}]`;
    requireObject(row, field);
    requireKnownFields(row, field, rowProperties);
    return Object.fromEntries(Object.entries(rowProperties).map(([name, schema]) => [name, requiredText(row[name], `${field}.${name}`, { max: schema.maxLength })]));
  });
  requireDistinctText(rows.map(row => row.aspect), "paired change aspects");
  return { ...presentationText(value), beforeLabel: requiredText(value.beforeLabel, "beforeLabel", { max: LIMITS.heading }), center: requiredText(value.center, "center", { max: LIMITS.heading }), afterLabel: requiredText(value.afterLabel, "afterLabel", { max: LIMITS.heading }), rows };
}
export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutInterventionSeams(parameters, measureText, options);
  return { body: React.createElement(InterventionSeamsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
