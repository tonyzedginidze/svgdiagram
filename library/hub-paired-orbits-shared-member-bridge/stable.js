import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, requireKnownFields, requireList, requiredText, requiredExactText, presentationInstruction, presentationText } from "svgdiagram-ai/kit";
import { PairedHubsBody, layoutPairedHubs } from "./hub-paired-orbits-shared-member-bridge.jsx";
export const id = "hub-paired-orbits-shared-member-bridge";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const groupFields = { id: text(18), name: text(24), description: text(38) }, subjectFields = { title: text(26), description: text(44) }, nodeFields = { group: text(18), title: text(22) };
const record = properties => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, groups: { type: "array", minItems: 2, maxItems: 2, items: record(groupFields) }, subject: record(subjectFields), nodes: { type: "array", minItems: 6, maxItems: 6, items: record(nodeFields) } }, required: ["groups", "subject", "nodes"] };
export const systemInstruction = "Show two hubs with their separate satellite memberships and one distinct member shared by both. Useful for departments sharing a capability, partner ecosystems sharing a provider, or regional networks sharing a facility. groups contains exactly two records with exact internal id up to 18, name up to 24 and description up to 38. subject with title up to 26 and description up to 44 is the one member belonging to both hubs. nodes contains six records with exact supplied group reference up to 18 and title up to 22, exactly three private members per group. Preserve supplied group order and each group's member order. A caption may repeat; exact group ids, not captions, own membership. The central bridge is a shared member, not a third hub, a group merged into the other, a reporting role or a directional handoff. Distances and sizes are schematic and never strength or volume. Never invent endorsements, affiliations or quantities. " + presentationInstruction("that names the two hubs and their shared member");
export function validate(value) {
 requireKnownFields(value, "parameters", responseSchema.properties);
 const groups = requireList(value.groups, "groups", { min: 2, max: 2 }).map((group, index) => { const field = `groups[${index}]`; requireKnownFields(group, field, groupFields); return { id: requiredExactText(group.id, `${field}.id`, { max: 18 }), name: requiredText(group.name, `${field}.name`, { max: 24 }), description: requiredText(group.description, `${field}.description`, { max: 38 }) }; });
 if (new Set(groups.map(group => group.id)).size !== 2) throw new TypeError("Hubs must have distinct exact identifiers");
 requireKnownFields(value.subject, "subject", subjectFields);
 const subject = { title: requiredText(value.subject.title, "subject.title", { max: 26 }), description: requiredText(value.subject.description, "subject.description", { max: 44 }) };
 const nodes = requireList(value.nodes, "nodes", { min: 6, max: 6 }).map((node, index) => { const field = `nodes[${index}]`; requireKnownFields(node, field, nodeFields); const group = requiredExactText(node.group, `${field}.group`, { max: 18 }); if (!groups.some(entry => entry.id === group)) throw new TypeError(`${field}.group must match an exact supplied hub`); return { group, title: requiredText(node.title, `${field}.title`, { max: 22 }) }; });
 for (const group of groups) if (nodes.filter(node => node.group === group.id).length !== 3) throw new TypeError("Each hub requires exactly three private satellite members");
 return { ...presentationText(value), groups, subject, nodes };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) { const layout = layoutPairedHubs(parameters, measureText, options); return { body: React.createElement(PairedHubsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) }; }
export default { id, responseSchema, systemInstruction, options, validate, render };
