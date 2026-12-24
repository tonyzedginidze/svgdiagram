import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { SetMembershipBody, layoutSetMembership } from "./venn-three-sets-lettered-membership-legend.jsx";

export const id = "venn-three-sets-lettered-membership-legend";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const setProperties = { id: text(20), name: text(24) };
const nodeProperties = { id: { ...text(1), pattern: "^[A-Z]$" }, title: text(30), description: text(50), sets: { type: "array", minItems: 0, maxItems: 3, items: text(20) } };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    itemLabel: { type: "string", minLength: 1, maxLength: 28 },
    sets: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties: setProperties, required: ["id", "name"] } },
    nodes: { type: "array", minItems: 1, maxItems: 6, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "title", "description", "sets"] } },
  }, required: ["itemLabel", "sets", "nodes"],
};
export const systemInstruction = `Show items classified by exact supplied membership in three named sets, with shared classifications grouped at one point: initiatives against fit criteria, features against customer needs, vendors against requirements, skills across roles or ideas across goals. Give itemLabel up to 28 characters as the heading over the item legend, naming what the items are. Give exactly three sets in supplied order: first top left, second top right, third below. Each set has a unique exact id up to 20 characters and distinct name up to 24. Give one to six nodes in supplied order: items with unique exact single-uppercase-letter id A-Z, title up to 30, description up to 50 and sets array naming zero to three distinct exact supplied set ids. An empty sets array explicitly means outside all three sets; it is not unknown membership. Never infer membership from item wording, array position or set name. Preserve every supplied membership and full item wording. Item keys identify correspondence, not rank. Items with identical membership share one exact marker with all their keys in source order. Circle areas, position within a region and point spacing are schematic and do not encode amounts, scores, strength, priority or approval. Never invent classifications, observations, metrics, dates, probabilities or outcomes. Use supplied facts and concise informative wording; identify fictional classifications visibly in subtext. ${presentationInstruction("that names the classified items and sets")}`;
const OMITTED_OPTIONS = new Set(["iconSize", "alignment"]);
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))), accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.sets, "sets", { min: 3, max: 3, noun: "sets" });
  const sets = value.sets.map((set, index) => {
    const field = `sets[${index}]`;
    requireKnownFields(set, field, setProperties);
    return { id: requiredExactText(set.id, `${field}.id`, { max: 20 }), name: requiredText(set.name, `${field}.name`, { max: 24 }) };
  });
  if (new Set(sets.map(set => set.id)).size !== 3) throw new TypeError("Set ids must be distinct exact identifiers");
  requireDistinctText(sets.map(set => set.name), "set names");
  requireList(value.nodes, "nodes", { min: 1, max: 6, noun: "classified items" });
  const nodes = value.nodes.map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    const key = requiredExactText(node.id, `${field}.id`, { max: 1 });
    if (!/^[A-Z]$/.test(key)) throw new TypeError(`${field}.id must be one uppercase letter A-Z`);
    requireList(node.sets, `${field}.sets`, { min: 0, max: 3, noun: "exact set references" });
    const references = node.sets.map((reference, at) => {
      const exact = requiredExactText(reference, `${field}.sets[${at}]`, { max: 20 });
      if (!sets.some(set => set.id === exact)) throw new TypeError(`${field}.sets[${at}] must name an exact supplied set id`);
      return exact;
    });
    if (new Set(references).size !== references.length) throw new TypeError(`${field}.sets must not repeat a set reference`);
    return { id: key, title: requiredText(node.title, `${field}.title`, { max: 30 }), description: requiredText(node.description, `${field}.description`, { max: 50 }), sets: references };
  });
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new TypeError("Item keys must be distinct");
  return { ...presentationText(value), itemLabel: requiredText(value.itemLabel, "itemLabel", { max: 28 }), sets, nodes };
}
export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSetMembership(parameters, measureText, options, localize);
  return { body: React.createElement(SetMembershipBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
