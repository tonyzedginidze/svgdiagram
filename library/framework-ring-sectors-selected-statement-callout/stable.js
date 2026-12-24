import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { RingChoiceBody, layoutRingChoice } from "./framework-ring-sectors-selected-statement-callout.jsx";

export const id = "framework-ring-sectors-selected-statement-callout";
const displayPattern = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const text = maxLength => ({ type: "string", minLength: 1, maxLength, pattern: displayPattern });
const subjectProperties = { title: text(28), description: text(72) };
const optionProperties = { id: text(12), name: text(24) };
const recordSchema = properties => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  subject: recordSchema(subjectProperties),
  options: { type: "array", minItems: 3, maxItems: 4, items: recordSchema(optionProperties) },
  selectedId: text(12),
  selectedLabel: text(32),
}, required: ["subject", "options", "selectedId", "selectedLabel"] };
export const options = {
  cardFill: { ...DESIGN_STYLE_OPTIONS.cardFill, label: "Selected sector fill", default: "tinted" },
  cardShape: { ...DESIGN_STYLE_OPTIONS.cardShape, label: "Statement panel shape" },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  ...LINE_STYLE_OPTIONS,
  lineStyle: { ...LINE_STYLE_OPTIONS.lineStyle, label: "Statement leader" },
  accent: { type: "color", label: "Accent", optional: true },
};
export const systemInstruction = `Show one supplied choice among three or four considered options around a shared core, with one supplied statement about the selected option, such as a target audience and its positioning, a pilot region and why it goes first, a shortlisted vendor and the deciding reason, or a chosen scenario and its premise. Give subject.title of 1 to 28 characters naming the shared core and subject.description of 1 to 72 containing the statement that applies only to the explicitly selected option. Give 3 to 4 options in supplied clockwise order, each with a distinct exact id of 1 to 12 and distinct name of 1 to 24 naming a considered option. Give selectedId exactly matching one supplied option id. Give selectedLabel of 1 to 32 as the heading over the statement, naming its role in the request's own terms (such as Selected audience positioning or Why this region first). The ring may rotate to attach the selected option's callout, while preserving clockwise source adjacency and every identity. One selected sector receives the statement; do not invent separate statements for the other options. Preserve supplied selection rather than deriving it from names or the wording of the statement. Unselected means considered but not chosen in this plan, never ineligible or rejected. Equal sectors are schematic and establish neither population shares, priority, importance, score nor confidence. Missing selection, an empty option list or a missing statement is unsupported and must not be filled with an invented choice. All owned text and ids are single-line semantic text that may wrap, excluding Unicode control, format, line-separator and paragraph-separator categories. Never invent observations, scores, sizes, performance, dates or a recommendation. Identify illustrative plans visibly. ${presentationInstruction("that names the choice")}`;
function display(value, field, schema, exact = false) {
  if (typeof value === "string" && !new RegExp(schema.pattern, "u").test(value)) throw new TypeError(`${field} must use supported single-line text`);
  return (exact ? requiredExactText : requiredText)(value, field, { max: schema.maxLength });
}
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.subject, "subject");
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: display(value.subject.title, "subject.title", subjectProperties.title), description: display(value.subject.description, "subject.description", subjectProperties.description) };
  requireList(value.options, "options", { min: 3, max: 4, noun: "considered options" });
  const choices = value.options.map((option, i) => {
    const field = `options[${i}]`;
    requireObject(option, field);
    requireKnownFields(option, field, optionProperties);
    return { id: display(option.id, `${field}.id`, optionProperties.id, true), name: display(option.name, `${field}.name`, optionProperties.name) };
  });
  if (new Set(choices.map(option => option.id)).size !== choices.length) throw new TypeError("Option ids must be distinct");
  requireDistinctText(choices.map(option => option.name), "option names");
  const selectedId = display(value.selectedId, "selectedId", responseSchema.properties.selectedId, true);
  if (!choices.some(option => option.id === selectedId)) throw new TypeError("selectedId must reference one exact supplied option");
  const selectedLabel = display(value.selectedLabel, "selectedLabel", responseSchema.properties.selectedLabel);
  return { ...presentationText(value), subject, options: choices, selectedId, selectedLabel };
}
export function render({ title, subtext, ...parameters }, { measureText, options = {}, label: localize = englishLabels }) {
  const layout = layoutRingChoice(parameters, measureText, options, localize);
  return { body: React.createElement(RingChoiceBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
