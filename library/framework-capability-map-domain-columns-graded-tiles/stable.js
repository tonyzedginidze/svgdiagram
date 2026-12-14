import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { CapabilityMapBody, layoutCapabilityMap } from "./framework-capability-map-domain-columns-graded-tiles.jsx";

export const id = "framework-capability-map-domain-columns-graded-tiles";

const LIMITS = Object.freeze({
  groups: [3, 6], entries: [8, 36], perGroup: 12, levels: [3, 4], groupName: 24, entryName: 28, levelName: 16, levelLabel: 20, flagLabel: 24,
});

export const systemInstruction = `Show a capability map: ${LIMITS.groups[0]} to ${LIMITS.groups[1]} ordered domains side by side, each holding the capabilities that belong to it, every capability shaded by its supplied grade on one ordered scale. It suits an enterprise capability map graded by maturity, an investment heat map, a readiness or risk rating by function, or a service catalog by coverage.
Give levelLabel, 1–${LIMITS.levelLabel} characters naming what the grades rate (such as Maturity or Investment), and levelNames, ${LIMITS.levels[0]} or ${LIMITS.levels[1]} distinct grade names of 1–${LIMITS.levelName} characters, ordered lowest to highest.
Give groups in reading order, each with a distinct name of 1–${LIMITS.groupName} characters. Give ${LIMITS.entries[0]} to ${LIMITS.entries[1]} entries, each with a name of 1–${LIMITS.entryName} characters, group, the exact name of its domain, and level, the exact grade name it is supplied with; at most ${LIMITS.perGroup} per domain, names distinct within a domain, in the request's order. Grades come only from the request or a stated assessment; never infer a grade from a capability's name or position, and never add capabilities to fill a domain.
Optionally mark capabilities with flagged: true (such as strategic priorities); when any capability is flagged, give flagLabel, 1–${LIMITS.flagLabel} characters saying what the mark means; otherwise leave both out. ${presentationInstruction("that names the capability map")}`;

const entrySchema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: LIMITS.entryName },
    group: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
    level: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
    flagged: { type: "boolean" },
  },
  required: ["name", "group", "level"],
  additionalProperties: false,
};

const groupSchema = {
  type: "object",
  properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.groupName } },
  required: ["name"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levelLabel: { type: "string", minLength: 1, maxLength: LIMITS.levelLabel },
    levelNames: { type: "array", minItems: LIMITS.levels[0], maxItems: LIMITS.levels[1], items: { type: "string", minLength: 1, maxLength: LIMITS.levelName } },
    groups: { type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1], items: groupSchema },
    entries: { type: "array", minItems: LIMITS.entries[0], maxItems: LIMITS.entries[1], items: entrySchema },
    flagLabel: { type: "string", minLength: 1, maxLength: LIMITS.flagLabel },
  },
  required: ["levelLabel", "levelNames", "groups", "entries"],
  additionalProperties: false,
};

export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "typography", "spacing"].map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntry(entry, index, groupNames, levelNames) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  requireKnownFields(entry, field, entrySchema.properties);
  const name = requiredText(entry.name, `${field}.name`, { max: LIMITS.entryName });
  const group = requiredExactText(entry.group, `${field}.group`, { max: LIMITS.groupName });
  if (!groupNames.includes(group)) throw new TypeError(`${field}.group must be one of the group names: ${groupNames.join(", ")}`);
  const level = requiredExactText(entry.level, `${field}.level`, { max: LIMITS.levelName });
  if (!levelNames.includes(level)) throw new TypeError(`${field}.level must be one of the levelNames: ${levelNames.join(", ")}`);
  if (entry.flagged === undefined) return { name, group, level };
  if (typeof entry.flagged !== "boolean") throw new TypeError(`${field}.flagged must be true or false`);
  return { name, group, level, flagged: entry.flagged };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levelLabel = requiredText(value.levelLabel, "levelLabel", { max: LIMITS.levelLabel });
  requireList(value.levelNames, "levelNames", { min: LIMITS.levels[0], max: LIMITS.levels[1], noun: "grade names" });
  const levelNames = value.levelNames.map((name, index) => requiredExactText(name, `levelNames[${index}]`, { max: LIMITS.levelName }));
  requireDistinctText(levelNames, "levelNames");
  requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "domains" });
  const groups = value.groups.map((group, index) => {
    requireObject(group, `groups[${index}]`);
    requireKnownFields(group, `groups[${index}]`, groupSchema.properties);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: LIMITS.groupName }) };
  });
  const groupNames = groups.map((group) => group.name);
  requireDistinctText(groupNames, "groups[].name");
  requireList(value.entries, "entries", { min: LIMITS.entries[0], max: LIMITS.entries[1], noun: "capabilities" });
  const entries = value.entries.map((entry, index) => validEntry(entry, index, groupNames, levelNames));
  for (const name of groupNames) {
    const members = entries.filter((entry) => entry.group === name).map((entry) => entry.name);
    if (!members.length) throw new TypeError(`Domain ${name} holds no capabilities; give at least one or leave the domain out`);
    if (members.length > LIMITS.perGroup) throw new TypeError(`Domain ${name} holds ${members.length} capabilities; at most ${LIMITS.perGroup}`);
    requireDistinctText(members, `capabilities in domain ${name}`);
  }
  const anyFlagged = entries.some((entry) => entry.flagged);
  if (anyFlagged && value.flagLabel === undefined) throw new TypeError("Give flagLabel, saying what the flag marks, when any capability is flagged");
  if (!anyFlagged && value.flagLabel !== undefined) throw new TypeError("Leave flagLabel out when no capability is flagged");
  const flagLabel = anyFlagged ? { flagLabel: requiredText(value.flagLabel, "flagLabel", { max: LIMITS.flagLabel }) } : {};
  return { ...presentationText(value), levelLabel, levelNames, groups, entries, ...flagLabel };
}

export function render({ title, subtext, ...content }, { measureText, options }) {
  const domains = content.groups.map((group) => ({ ...group, entries: content.entries.filter((entry) => entry.group === group.name) }));
  const layout = layoutCapabilityMap({ ...content, domains }, measureText, options);
  return {
    body: React.createElement(CapabilityMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
