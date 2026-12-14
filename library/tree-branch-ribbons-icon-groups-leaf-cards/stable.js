import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { RibbonTreeBody, layoutRibbonTree } from "./tree-branch-ribbons-icon-groups-leaf-cards.jsx";

export const id = "tree-branch-ribbons-icon-groups-leaf-cards";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const subjectProperties = { title: text(40), description: text(48), icon: text(64) };
const groupProperties = { id: text(20), name: text(26), description: text(40), icon: text(64) };
const nodeProperties = { id: text(20), group: text(20), title: text(28), description: text(42) };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subjectLabel: text(24),
    subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title", "description", "icon"] },
    groups: { type: "array", minItems: 2, maxItems: 3, items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["id", "name", "description", "icon"] } },
    nodes: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "group", "title", "description"] } },
  }, required: ["subjectLabel", "subject", "groups", "nodes"],
};
export const systemInstruction = `Show one subject decomposed into two or three groups and their specific leaf items, as a top-down branching ribbon tree: a goal into levers and actions, a product into capability areas and features, a program into workstreams and initiatives, or a topic into themes and examples. Give subjectLabel up to 24 characters naming what the subject is, such as Goal, Product or Program. Give subject with title up to 40 characters naming it, description up to 48 explaining its context and fitting icon. Give two to three groups in supplied left-to-right order: each has a unique exact id up to 20 characters, name up to 26, description up to 40 explaining its role and fitting icon. Give flat nodes naming the leaf items: exactly one or two per group, two to six total. Each has a unique exact id up to 20, group exactly referencing its supplied parent group id, title up to 28 naming the item and description up to 42 saying what it entails. Node ids are distinct from group ids. Group membership is exact, not inferred from node position; preserve supplied node order within each group. Do not invent items to populate a group. The ribbons show membership only and carry no proven causal effect, priority, weights, budget share or sequence. Never invent observed results, quantities, commitments, dates, probabilities or guaranteed outcomes. Use request facts and your own knowledge for concise informative wording; visibly identify illustrative or proposed content in subtext. Icons are fitting Tabler identifiers such as tabler:target, tabler:users or tabler:refresh, and thesvg-color logos for named companies or products. ${presentationInstruction("that names the subject and how it breaks down")}`;
export const options = { ...DESIGN_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: requiredText(value.subject.title, "subject.title", { max: 40 }), description: requiredText(value.subject.description, "subject.description", { max: 48 }), icon: requiredIcon(value.subject.icon, "subject.icon") };
  requireList(value.groups, "groups", { min: 2, max: 3, noun: "groups" });
  const groups = value.groups.map((group, index) => {
    const field = `groups[${index}]`;
    requireKnownFields(group, field, groupProperties);
    return { id: requiredExactText(group.id, `${field}.id`, { max: 20 }), name: requiredText(group.name, `${field}.name`, { max: 26 }), description: requiredText(group.description, `${field}.description`, { max: 40 }), icon: requiredIcon(group.icon, `${field}.icon`) };
  });
  if (new Set(groups.map(group => group.id)).size !== groups.length) throw new TypeError("Group ids must be distinct");
  requireList(value.nodes, "nodes", { min: 2, max: 6, noun: "leaf nodes" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    const group = requiredExactText(node.group, `${field}.group`, { max: 20 });
    if (!groups.some(record => record.id === group)) throw new TypeError(`${field}.group must reference an exact supplied group id`);
    return { id: requiredExactText(node.id, `${field}.id`, { max: 20 }), group, title: requiredText(node.title, `${field}.title`, { max: 28 }), description: requiredText(node.description, `${field}.description`, { max: 42 }) };
  });
  if (new Set([...groups, ...nodes].map(record => record.id)).size !== groups.length + nodes.length) throw new TypeError("Node and group ids must all be distinct");
  if (groups.some(group => { const count = nodes.filter(node => node.group === group.id).length; return count < 1 || count > 2; })) throw new TypeError("Each group must have one or two explicit leaf nodes");
  return { ...presentationText(value), subjectLabel: requiredText(value.subjectLabel, "subjectLabel", { max: 24 }), subject, groups, nodes };
}
export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutRibbonTree(parameters, measureText, options);
  return { body: React.createElement(RibbonTreeBody, { layout, groups: parameters.groups, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
