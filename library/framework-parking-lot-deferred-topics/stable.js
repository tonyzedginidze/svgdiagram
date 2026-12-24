import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { ParkingLotBody, layoutParkingLot } from "./framework-parking-lot-deferred-topics.jsx";

export const id = "framework-parking-lot-deferred-topics";

const LIMITS = Object.freeze({
  groups: { min: 2, max: 3 }, entries: { min: 2, max: 12 }, capacity: { min: 2, max: 6 }, duration: { min: 0, max: 99 },
  name: 24, label: 40, durationLabel: 24,
});

export const systemInstruction = `Show ${LIMITS.groups.min} to ${LIMITS.groups.max} groups of deferred items as painted rows of parking bays in one lot, each item a solid car parked in a bay of its group's row, colored by how long it has been parked and numbered on its roof, with open bays dashed and a numbered list per row beside the lot. Use for whatever has been "put in the parking lot": meeting topics deferred to a later session, feature ideas held for a future release, decisions waiting on information, requests queued for a later budget.
Give a durationLabel of 1 to ${LIMITS.durationLabel} characters naming how long items have waited in one unit, such as Weeks parked or Days waiting.
Give the groups in row order, back row first, each with a name of 1 to ${LIMITS.name} characters and a capacity: the whole number of bays the row holds, ${LIMITS.capacity.min} to ${LIMITS.capacity.max}, only as the request states or implies it, never invented beyond the items it must hold.
Give ${LIMITS.entries.min} to ${LIMITS.entries.max} entries listed group by group in the groups' order, each with a label of 1 to ${LIMITS.label} characters saying specifically what was deferred, its group (the exact name of one group), and duration, the whole number of units it has been parked, from ${LIMITS.duration.min} to ${LIMITS.duration.max}. Every group holds at least one entry and no more entries than its capacity. Durations come only from the request; never invent them.
${presentationInstruction("that names what was deferred")}`;

const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max, description: "Whole number of bays in the row." },
};

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  group: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the group the entry is parked in." },
  duration: { type: "integer", minimum: LIMITS.duration.min, maximum: LIMITS.duration.max, description: "Whole units the entry has been parked, in the unit durationLabel names." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    durationLabel: { type: "string", minLength: 1, maxLength: LIMITS.durationLabel },
    groups: { type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "capacity"] } },
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "group", "duration"] } },
  },
  required: ["durationLabel", "groups", "entries"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function wholeNumber(value, field, { min, max }) {
  if (!Number.isInteger(value) || value < min || value > max) throw new TypeError(`${field} must be a whole number from ${min} to ${max}`);
  return value;
}

function validGroup(group, index) {
  const path = `groups[${index}]`;
  requireKnownFields(group, path, groupProperties);
  return { name: requiredExactText(group.name, `${path}.name`, { max: LIMITS.name }), capacity: wholeNumber(group.capacity, `${path}.capacity`, LIMITS.capacity) };
}

function validEntry(entry, index, names) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  const group = requiredExactText(entry.group, `${path}.group`, { max: LIMITS.name });
  if (!names.includes(group)) throw new TypeError(`${path}.group must be the exact name of one group: ${names.join(", ")}`);
  return { label: requiredText(entry.label, `${path}.label`, { max: LIMITS.label }), group, duration: wholeNumber(entry.duration, `${path}.duration`, LIMITS.duration) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const durationLabel = requiredText(value.durationLabel, "durationLabel", { max: LIMITS.durationLabel });
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map(validGroup);
  requireDistinctText(groups.map((group) => group.name), "group names");
  const names = groups.map((group) => group.name);
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map((entry, index) => validEntry(entry, index, names));
  const order = entries.map((entry) => names.indexOf(entry.group));
  if (order.some((position, index) => index && position < order[index - 1])) throw new TypeError("entries must be listed group by group in the groups' order");
  groups.forEach((group) => {
    const parked = entries.filter((entry) => entry.group === group.name).length;
    if (!parked) throw new TypeError(`group "${group.name}" must hold at least one entry`);
    if (parked > group.capacity) throw new TypeError(`group "${group.name}" holds ${parked} entries but has only ${group.capacity} bays; raise its capacity or move entries`);
  });
  return { ...presentationText(value), durationLabel, groups, entries };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutParkingLot(parameters, measureText, options, localize);
  return { body: React.createElement(ParkingLotBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
