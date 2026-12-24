import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { ClaimPyramidBody, layoutClaimPyramid } from "./pyramid-claim-keyed-reason-support-bands.jsx";

export const id = "pyramid-claim-keyed-reason-support-bands";
const text = max => ({ type: "string", minLength: 1, maxLength: max });
const subjectProperties = { title: text(68) };
const groupProperties = { id: text(20), title: text(28), description: text(56) };
const nodeProperties = { id: text(20), group: text(20), title: text(32), description: text(54) };
const records = (properties, min, max) => ({ type: "array", minItems: min, maxItems: max, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title"] }, groups: records(groupProperties, 2, 3), nodes: records(nodeProperties, 2, 6) }, required: ["subject", "groups", "nodes"] };
export const systemInstruction = `Show an argument hierarchy: one proposed claim above its peer reasons, with the exact support for each reason beneath it. Suits executive recommendations, offer pitches, research or policy summaries, hiring or investment cases and project proposals. Give subject.title of 1 to 68 characters stating the proposed claim. Give 2 to 3 groups in supplied reason order. Each has a unique exact id of 1 to 20 characters, title of 1 to 28 characters naming that reason and description of 1 to 56 characters explaining it. Give 2 to 6 nodes in supplied within-reason order, exactly 1 to 2 per reason. Each has a unique exact id of 1 to 20 characters, group exactly referencing its reason id, title of 1 to 32 characters naming its supporting item, such as a document, example, finding or plan, and description of 1 to 54 characters explaining its relevance. Preserve every exact reason-support assignment and supplied order. Supporting items describe supplied or illustrative support, not invented interview evidence, verified results, endorsements or proof. The pyramid represents argument hierarchy, not quantities, priority weights, causality or formal logical validity. Use supplied facts and informative wording; never invent amounts, dates, percentages, commitments or outcomes. Frame proposed or fictional examples visibly in subtext. ${presentationInstruction("that names the argument")}`;
const OMITTED_OPTIONS = new Set(["iconShape", "iconSize", "iconPaint", "iconShell", "alignment"]);
export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
function record(value, field, properties) {
  requireObject(value, field);
  requireKnownFields(value, field, properties);
  return Object.fromEntries(Object.entries(properties).map(([name, schema]) => [name, ["id", "group"].includes(name) ? requiredExactText(value[name], `${field}.${name}`, { max: schema.maxLength }) : requiredText(value[name], `${field}.${name}`, { max: schema.maxLength })]));
}
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.groups, "groups", { min: 2, max: 3, noun: "reasons" });
  requireList(value.nodes, "nodes", { min: 2, max: 6, noun: "supporting items" });
  const subject = record(value.subject, "subject", subjectProperties);
  const groups = value.groups.map((group, i) => record(group, `groups[${i}]`, groupProperties));
  const nodes = value.nodes.map((node, i) => record(node, `nodes[${i}]`, nodeProperties));
  if (new Set(groups.map(group => group.id)).size !== groups.length) throw new TypeError("Reason ids must be distinct exact identifiers");
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new TypeError("Supporting item ids must be distinct exact identifiers");
  for (const node of nodes) if (!groups.some(group => group.id === node.group)) throw new TypeError(`Unknown reason reference: ${node.group}`);
  for (const group of groups) {
    const count = nodes.filter(node => node.group === group.id).length;
    if (count < 1 || count > 2) throw new TypeError("Every reason requires 1 to 2 exact supporting items");
  }
  return { ...presentationText(value), subject, groups, nodes };
}
export function render({ title, subtext, subject, groups, nodes }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutClaimPyramid(subject, groups, nodes, measureText, options, localize);
  return { body: React.createElement(ClaimPyramidBody, { layout, groups, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
