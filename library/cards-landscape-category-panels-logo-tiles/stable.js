import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireList,
  requireObject, requiredExactText, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LandscapeBody, layoutLandscape } from "./cards-landscape-category-panels-logo-tiles.jsx";

export const id = "cards-landscape-category-panels-logo-tiles";

const LIMITS = Object.freeze({ groups: [3, 8], entries: [6, 48], perGroup: 16, groupName: 28, entryName: 24 });

export const systemInstruction = `Show a landscape: ${LIMITS.groups[0]} to ${LIMITS.groups[1]} ordered categories, each a panel holding the members that belong to it, such as vendors in a market by segment, partners in an ecosystem by role, portfolio companies by sector, or tools in a stack by function.
Give groups in the order the panels should read, each with a distinct name of 1–${LIMITS.groupName} characters and an optional Tabler icon for the category; give an icon for every group or for none.
Give ${LIMITS.entries[0]} to ${LIMITS.entries[1]} entries, each with a name of 1–${LIMITS.entryName} characters (the company, product, partner, or tool), group, the exact name of its group, and an optional icon; give an icon for every entry or for none. A group holds at most ${LIMITS.perGroup} entries, and a name appears once per group; the same member may appear in several groups when it truly belongs to each. Keep entries in the order the request gives within each group. Panel counts come from the entries; never add members to fill a category, and never invent rankings, market shares, funding, or dates.
Icons: use the logo from thesvg-color for every named company or product, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:openai-light, thesvg-color:salesforce, thesvg-color:github-light); logo names spell dots out (thesvg-color:nextdotjs). Use a Tabler icon for a generic member or one without a logo (such as tabler:building, tabler:robot), and for groups (such as tabler:brain, tabler:code, tabler:chart-bar). ${presentationInstruction("that names the landscape")}`;

const groupSchema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
    icon: { type: "string", maxLength: 64 },
  },
  required: ["name"],
};

const entrySchema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: LIMITS.entryName },
    group: { type: "string", minLength: 1, maxLength: LIMITS.groupName },
    icon: { type: "string", maxLength: 64 },
  },
  required: ["name", "group"],
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: { type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1], items: groupSchema },
    entries: { type: "array", minItems: LIMITS.entries[0], maxItems: LIMITS.entries[1], items: entrySchema },
  },
  required: ["groups", "entries"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "alignment")),
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroup(group, index) {
  const field = `groups[${index}]`;
  requireObject(group, field);
  const name = requiredExactText(group.name, `${field}.name`, { max: LIMITS.groupName });
  return group.icon === undefined ? { name } : { name, icon: requiredIcon(group.icon, `${field}.icon`) };
}

function validEntry(entry, index, groupNames) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  const name = requiredText(entry.name, `${field}.name`, { max: LIMITS.entryName });
  const group = requiredExactText(entry.group, `${field}.group`, { max: LIMITS.groupName });
  if (!groupNames.includes(group)) throw new TypeError(`${field}.group must be one of the group names: ${groupNames.join(", ")}`);
  return entry.icon === undefined ? { name, group } : { name, group, icon: requiredIcon(entry.icon, `${field}.icon`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" });
  requireList(value.entries, "entries", { min: LIMITS.entries[0], max: LIMITS.entries[1], noun: "entries" });
  const groups = value.groups.map(validGroup);
  const groupNames = groups.map((group) => group.name);
  requireDistinctText(groupNames, "groups[].name");
  requireAllOrNone(groups, "icon", "Give an icon for every group or for none");
  const entries = value.entries.map((entry, index) => validEntry(entry, index, groupNames));
  requireAllOrNone(entries, "icon", "Give an icon for every entry or for none");
  for (const name of groupNames) {
    const members = entries.filter((entry) => entry.group === name).map((entry) => entry.name);
    if (members.length > LIMITS.perGroup) throw new TypeError(`Group ${name} holds ${members.length} entries; at most ${LIMITS.perGroup}`);
    requireDistinctText(members, `entries in group ${name}`);
  }
  return { ...presentationText(value), groups, entries };
}

export function render({ title, subtext, groups, entries }, { measureText, options }) {
  const panels = groups.map((group) => ({ ...group, entries: entries.filter((entry) => entry.group === group.name) }));
  const layout = layoutLandscape(panels, measureText, options);
  return {
    body: React.createElement(LandscapeBody, { panels, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
