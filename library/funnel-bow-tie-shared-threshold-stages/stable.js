import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { BowTieBody, layoutBowTie } from "./funnel-bow-tie-shared-threshold-stages.jsx";

export const id = "funnel-bow-tie-shared-threshold-stages";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const groupProperties = { id: text(20), title: text(30) };
const stageProperties = { group: text(20), title: text(24), description: text(42) };
const subjectProperties = { title: text(24), description: text(42), icon: text(64) };
const records = (properties, count) => ({ type: "array", minItems: count, maxItems: count, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: records(groupProperties, 2),
    stages: records(stageProperties, 4),
    subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: Object.keys(subjectProperties) },
    footnote: text(64),
  },
  required: ["groups", "stages", "subject", "footnote"],
};
export const systemInstruction = `Show one left-to-right qualitative sequence that narrows its focus, crosses one shared threshold, and expands its activity or reach. Suits customer acquisition and growth around an agreement, employee recruitment and development around acceptance, or idea selection and rollout around funding. Give exactly two groups in phase order: the narrowing phase, then the expanding phase. Each has a unique exact id of 1 to 20 characters and a distinct title of 1 to 30 characters naming that phase in the request's own terms. Give exactly four stages in sequence order: two in the first group, then two in the second. Each has group exactly matching its phase's id, a title of 1 to 24 characters and a description of 1 to 42 characters naming the specific work or focus. Give subject with a title of 1 to 24 characters naming the shared threshold, a description of 1 to 42 characters stating its supplied basis or commitment, and a fitting supported icon. Give footnote of 1 to 64 characters stating in the request's language that the sequence is qualitative and widths do not represent quantities. The first phase flows into the threshold; the second flows out of it. Keep phase membership and stage order. Widths are qualitative narrowing and broadening, never measured quantities or conversion rates. Never invent amounts, percentages, evidence, dates, success guarantees or completed commitments. Preserve whether the sequence is proposed or observed. Identify a made-up example briefly in subtext. ${presentationInstruction("that names the narrowing and expanding sequence")} Use a fitting Tabler icon such as tabler:signature, tabler:flag or tabler:door-enter, and a thesvg-color logo for a named company or product, using its -light variant when available.`;
const STYLE_NAMES = ["cardShape", "cardFill", "borderWeight", "shadow", "typography", "iconShape", "iconSize", "iconPaint", "iconShell", "spacing", "finish"];
export const options = {
  ...Object.fromEntries(STYLE_NAMES.map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
function validateRecord(value, field, properties) {
  requireObject(value, field);
  requireKnownFields(value, field, properties);
  return Object.fromEntries(Object.entries(properties).map(([name, schema]) => [name, name === "icon" ? requiredIcon(value[name], `${field}.${name}`) : name === "id" || name === "group" ? requiredExactText(value[name], `${field}.${name}`, { max: schema.maxLength }) : requiredText(value[name], `${field}.${name}`, { max: schema.maxLength })]));
}
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.groups, "groups", { min: 2, max: 2, noun: "phases" });
  requireList(value.stages, "stages", { min: 4, max: 4, noun: "stages" });
  const groups = value.groups.map((group, i) => validateRecord(group, `groups[${i}]`, groupProperties));
  if (groups[0].id === groups[1].id) throw new TypeError("The narrowing and expanding phase ids must be distinct");
  requireDistinctText(groups.map(group => group.title), "Phase titles");
  const stages = value.stages.map((stage, i) => {
    const valid = validateRecord(stage, `stages[${i}]`, stageProperties);
    if (valid.group !== groups[Math.floor(i / 2)].id) throw new TypeError(`stages[${i}].group must exactly match its ordered phase ${groups[Math.floor(i / 2)].id}`);
    return valid;
  });
  const subject = validateRecord(value.subject, "subject", subjectProperties);
  const footnote = requiredText(value.footnote, "footnote", { max: 64 });
  return { ...presentationText(value), groups, stages, subject, footnote };
}
export function render({ title, subtext, groups, stages, subject, footnote }, { measureText, options }) {
  const layout = layoutBowTie(groups, stages, subject, footnote, measureText, options);
  return { body: React.createElement(BowTieBody, { layout, subject, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
