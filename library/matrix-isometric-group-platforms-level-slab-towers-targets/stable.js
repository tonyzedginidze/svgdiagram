import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { LevelTowersBody, layoutLevelTowers } from "./matrix-isometric-group-platforms-level-slab-towers-targets.jsx";

export const id = "matrix-isometric-group-platforms-level-slab-towers-targets";

const LIMITS = Object.freeze({
  levels: { min: 3, max: 5 }, levelName: 16, levelLabel: 20,
  groups: { min: 2, max: 4 }, groupName: 20,
  entries: { min: 4, max: 10 }, perGroup: { min: 2, max: 5 }, entryName: 24, keyLabel: 16,
});

export const systemInstruction = `Show an ordinal level assessment as an isometric floor: ${LIMITS.groups.min}–${LIMITS.groups.max} groups are touching platforms on one plinth, each holding ${LIMITS.perGroup.min}–${LIMITS.perGroup.max} assessed items as small towers of equal separated slabs, one slab per level on one shared scale of ${LIMITS.levels.min}–${LIMITS.levels.max} named levels. An item's slabs are solid up to its current level and outlined up to its optional target level, so the gap between them reads at a glance; a neutral scale tower names the levels once. It suits digital or data maturity assessments, security control audits, sales enablement skill levels and process or readiness reviews, grouped by domain, function or team.
Give levelLabel, 1–${LIMITS.levelLabel} characters naming what the levels rate (such as Maturity), and levels in ascending order, each with a distinct name of 1–${LIMITS.levelName} characters.
Give groups in reading order, each with a distinct name of 1–${LIMITS.groupName} characters. Give ${LIMITS.entries.min}–${LIMITS.entries.max} entries in the request's order, ${LIMITS.perGroup.min}–${LIMITS.perGroup.max} per group, each with a name of 1–${LIMITS.entryName} characters, distinct across the diagram, group, the exact name of its group, currentLevel, the exact name of its assessed level, and an optional targetLevel, the exact name of the level it aims for, at or above currentLevel. Use only assessments and targets supplied by the request; never invent levels or targets, and leave targetLevel out when the request gives none.
Give currentLabel, and give targetLabel exactly when at least one entry has a targetLevel: the key's names for assessed and aimed-for levels in the request's language, each 1–${LIMITS.keyLabel} characters (such as Current and Target). ${presentationInstruction("that names the assessment")}`;

const nameProperties = (max) => ({ name: { type: "string", minLength: 1, maxLength: max } });
const levelReference = { type: "string", minLength: 1, maxLength: LIMITS.levelName };
const entryProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.entryName },
  group: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
  currentLevel: levelReference,
  targetLevel: levelReference,
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levelLabel: { type: "string", minLength: 1, maxLength: LIMITS.levelLabel },
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max,
      items: { type: "object", additionalProperties: false, properties: nameProperties(LIMITS.levelName), required: ["name"] },
    },
    groups: {
      type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: nameProperties(LIMITS.groupName), required: ["name"] },
    },
    entries: {
      type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max,
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["name", "group", "currentLevel"] },
    },
    currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  },
  required: ["levelLabel", "levels", "groups", "entries", "currentLabel"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validNamed(list, field, limits, max) {
  return requireList(list, field, { ...limits, noun: field }).map((item, index) => {
    requireObject(item, `${field}[${index}]`);
    requireKnownFields(item, `${field}[${index}]`, nameProperties(max));
    return { name: requiredExactText(item.name, `${field}[${index}].name`, { max }) };
  });
}

function reference(value, field, names, max) {
  const name = requiredExactText(value, field, { max });
  if (!names.includes(name)) throw new TypeError(`${field} must be the exact name of one of: ${names.join(", ")}`);
  return name;
}

function validEntry(entry, index, groupNames, levelNames) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  requireKnownFields(entry, field, entryProperties);
  const currentLevel = reference(entry.currentLevel, `${field}.currentLevel`, levelNames, LIMITS.levelName);
  const targetLevel = entry.targetLevel === undefined ? undefined : reference(entry.targetLevel, `${field}.targetLevel`, levelNames, LIMITS.levelName);
  if (targetLevel !== undefined && levelNames.indexOf(targetLevel) < levelNames.indexOf(currentLevel)) {
    throw new TypeError(`${field}.targetLevel must be at or above its currentLevel`);
  }
  return {
    name: requiredText(entry.name, `${field}.name`, { max: LIMITS.entryName }),
    group: reference(entry.group, `${field}.group`, groupNames, LIMITS.groupName),
    currentLevel,
    ...(targetLevel !== undefined && { targetLevel }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = validNamed(value.levels, "levels", LIMITS.levels, LIMITS.levelName);
  const levelNames = levels.map((level) => level.name);
  requireDistinctText(levelNames, "levels[].name");
  const groups = validNamed(value.groups, "groups", LIMITS.groups, LIMITS.groupName);
  const groupNames = groups.map((group) => group.name);
  requireDistinctText(groupNames, "groups[].name");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const entries = value.entries.map((entry, index) => validEntry(entry, index, groupNames, levelNames));
  requireDistinctText(entries.map((entry) => entry.name), "entries[].name");
  for (const name of groupNames) {
    const count = entries.filter((entry) => entry.group === name).length;
    if (count < LIMITS.perGroup.min || count > LIMITS.perGroup.max) throw new TypeError(`Group ${name} must hold ${LIMITS.perGroup.min}–${LIMITS.perGroup.max} entries`);
  }
  const hasTargets = entries.some((entry) => entry.targetLevel !== undefined);
  if (!hasTargets && value.targetLabel !== undefined) throw new TypeError("targetLabel is given only when an entry has a targetLevel");
  return {
    ...presentationText(value),
    levelLabel: requiredText(value.levelLabel, "levelLabel", { max: LIMITS.levelLabel }),
    levels,
    groups,
    entries,
    currentLabel: requiredText(value.currentLabel, "currentLabel", { max: LIMITS.keyLabel }),
    ...(hasTargets && { targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.keyLabel }) }),
  };
}

export function render({ title, subtext, levelLabel, levels, groups, entries, currentLabel, targetLabel }, { measureText, options }) {
  const levelNames = levels.map((level) => level.name), groupNames = groups.map((group) => group.name);
  // Each group's entries stand together on its platform, in the supplied order.
  const towers = groupNames.flatMap((groupName, group) => entries.filter((entry) => entry.group === groupName).map((entry) => ({
    name: entry.name,
    group,
    current: levelNames.indexOf(entry.currentLevel) + 1,
    ...(entry.targetLevel !== undefined && { target: levelNames.indexOf(entry.targetLevel) + 1 }),
  })));
  const layout = layoutLevelTowers({ levels: levelNames, levelLabel, groups: groupNames, towers, currentLabel, targetLabel }, measureText, options);
  return {
    body: React.createElement(LevelTowersBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
