import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, TIMELINE_STYLE_OPTIONS, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { TraitProfileBody, layoutTraitProfile } from "./framework-context-opposed-trait-three-position-lanes.jsx";

export const id = "framework-context-opposed-trait-three-position-lanes";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const descriptor = { type: "object", additionalProperties: false, properties: { title: text(24), description: text(42) }, required: ["title", "description"] };
const subjectProperties = { title: text(32), description: text(64) };
const rowProperties = { label: text(20), left: descriptor, right: descriptor, kind: { type: "string", enum: ["left", "balanced", "right"] } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  subjectLabel: text(24),
  subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: Object.keys(subjectProperties) },
  rows: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: rowProperties, required: Object.keys(rowProperties) } },
}, required: ["subjectLabel", "subject", "rows"] };
export const systemInstruction = `Show supplied qualitative positions for one subject as opposed-trait lanes, such as a brand personality, a team's working style, a product's design principles, a leadership stance or a service's character. Give subjectLabel of 1 to 24 characters as the heading over the shared context, naming its role in the request's own terms (such as Brand context or Team charter). Give subject with title of 1 to 32 characters naming the subject and description of 1 to 64 giving its shared context. Give 2 to 4 rows in supplied order. Each row has label of 1 to 20 characters naming the trait, left and right objects each with title of 1 to 24 characters naming the opposed descriptor and description of 1 to 42 clarifying its meaning, and kind exactly left, balanced or right for the supplied categorical position. Keep each descriptor pair and chosen kind in its own exact row. Left and right refer to the supplied descriptors, never favorable or unfavorable judgments. Balanced is the named middle category, not a computed average or score. Use explicit supplied positions; never infer an assessment from the subject's name, copy or general knowledge. Never invent ratings, scores, measurements, quantities, dates, evidence or performance conclusions. Preserve supplied wording and order; identify illustrative or proposed positions visibly in subtext. ${presentationInstruction("that names the subject's chosen positions")}`;
const STYLE_KEYS = ["cardShape", "cardFill", "borderWeight", "shadow", "finish", "typography", "spacing"];
// The context reads as a quiet tinted panel without a border, as approved.
export const options = {
  ...Object.fromEntries(STYLE_KEYS.map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  cardFill: { ...DESIGN_STYLE_OPTIONS.cardFill, default: "tinted" },
  borderWeight: { ...DESIGN_STYLE_OPTIONS.borderWeight, default: "none" },
  ...TIMELINE_STYLE_OPTIONS,
  markerKind: { ...TIMELINE_STYLE_OPTIONS.markerKind, label: "Chosen position" },
  markerSize: { ...TIMELINE_STYLE_OPTIONS.markerSize, label: "Chosen position size" },
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const subjectLabel = requiredText(value.subjectLabel, "subjectLabel", { max: 24 });
  requireObject(value.subject, "subject");
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: requiredText(value.subject.title, "subject.title", { max: 32 }), description: requiredText(value.subject.description, "subject.description", { max: 64 }) };
  requireList(value.rows, "rows", { min: 2, max: 4, noun: "opposed trait choices" });
  const rows = value.rows.map((row, i) => {
    const field = `rows[${i}]`;
    requireObject(row, field);
    requireKnownFields(row, field, rowProperties);
    const record = { label: requiredText(row.label, `${field}.label`, { max: 20 }), kind: requireChoice(row.kind, `${field}.kind`, rowProperties.kind.enum) };
    for (const side of ["left", "right"]) {
      requireObject(row[side], `${field}.${side}`);
      requireKnownFields(row[side], `${field}.${side}`, descriptor.properties);
      record[side] = { title: requiredText(row[side].title, `${field}.${side}.title`, { max: 24 }), description: requiredText(row[side].description, `${field}.${side}.description`, { max: 42 }) };
    }
    requireDistinctText([record.left.title, record.right.title], `${field} opposed descriptors`);
    return record;
  });
  requireDistinctText(rows.map(row => row.label), "trait labels");
  return { ...presentationText(value), subjectLabel, subject, rows };
}
export function render({ title, subtext, ...parameters }, { measureText, options = {}, label: localize = englishLabels }) {
  const layout = layoutTraitProfile(parameters, measureText, options, localize);
  return { body: React.createElement(TraitProfileBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
