import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { ShadowBoardBody, layoutShadowBoard } from "./framework-shadow-board-missing-capabilities.jsx";

export const id = "framework-shadow-board-missing-capabilities";

const LIMITS = Object.freeze({ groups: { min: 2, max: 4 }, parts: { min: 4, max: 10 }, perGroup: { min: 1, max: 4 }, name: 24, label: 24, stateLabel: 16 });

export const systemInstruction = `Show an inventory of what should be on hand as a 5S shadow board: a pegboard with a painted tool silhouette for every expected item, grouped into ${LIMITS.groups.min} to ${LIMITS.groups.max} painted zones. An item that is in place hangs as a solid tool over its silhouette; a missing item leaves only the painted silhouette and an empty peg, so the gaps are seen at once, and each zone shows how many of its items are in place. Use for team capabilities by area, readiness checklists by workstream, controls or certifications by domain, equipment or licences by site, or platform features by module.
Give groups in display order, each with a distinct name of 1 to ${LIMITS.name} characters naming the zone. Give parts (${LIMITS.parts.min} to ${LIMITS.parts.max} in all, ${LIMITS.perGroup.min} to ${LIMITS.perGroup.max} per group, listed in their display order) each with a distinct label of 1 to ${LIMITS.label} characters naming the item, group: the exact name of its group, and placed: true when the request says the item is present, done or available, false when it is missing or not yet in place. Never guess a state the request does not give. The tool drawn for each item is only a picture; which tool an item gets carries no meaning.
placedLabel and missingLabel (1 to ${LIMITS.stateLabel} characters each) name the two states in the request's terms, such as In place and Missing, or Staffed and Open.
${presentationInstruction("that names the inventory and what is missing")}`;

const groupProperties = { name: { type: "string", minLength: 1, maxLength: LIMITS.name } };
const partProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  group: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "The exact name of the item's group." },
  placed: { type: "boolean", description: "True when the item is in place, false when it is missing." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    placedLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel },
    groups: { type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] } },
    parts: { type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max, items: { type: "object", additionalProperties: false, properties: partProperties, required: ["label", "group", "placed"] } },
  },
  required: ["placedLabel", "missingLabel", "groups", "parts"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map((group, index) => {
    requireKnownFields(group, `groups[${index}]`, groupProperties);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: LIMITS.name }) };
  });
  requireDistinctText(groups.map((group) => group.name), "group names");
  const names = new Set(groups.map((group) => group.name));
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map((part, index) => {
    const path = `parts[${index}]`;
    requireKnownFields(part, path, partProperties);
    const group = requiredExactText(part.group, `${path}.group`, { max: LIMITS.name });
    if (!names.has(group)) throw new TypeError(`${path}.group "${group}" must be the exact name of one of the groups`);
    if (typeof part.placed !== "boolean") throw new TypeError(`${path}.placed must be true or false`);
    return { label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }), group, placed: part.placed };
  });
  requireDistinctText(parts.map((part) => part.label), "part labels");
  groups.forEach((group) => {
    const count = parts.filter((part) => part.group === group.name).length;
    if (count < LIMITS.perGroup.min || count > LIMITS.perGroup.max) throw new TypeError(`group "${group.name}" holds ${count} parts; each group needs ${LIMITS.perGroup.min} to ${LIMITS.perGroup.max}`);
  });
  const placedLabel = requiredText(value.placedLabel, "placedLabel", { max: LIMITS.stateLabel });
  const missingLabel = requiredText(value.missingLabel, "missingLabel", { max: LIMITS.stateLabel });
  requireDistinctText([placedLabel, missingLabel], "placedLabel and missingLabel");
  return { ...presentationText(value), placedLabel, missingLabel, groups, parts };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutShadowBoard(parameters, measureText, options);
  return { body: React.createElement(ShadowBoardBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
