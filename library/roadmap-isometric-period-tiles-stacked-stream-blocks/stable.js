import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  validPeriods,
} from "svgdiagram-ai/kit";
import { PeriodTileStacksBody, layoutPeriodTileStacks } from "./roadmap-isometric-period-tiles-stacked-stream-blocks.jsx";

export const id = "roadmap-isometric-period-tiles-stacked-stream-blocks";
const LIMITS = Object.freeze({
  periods: { min: 3, max: 5 }, period: 12, groups: { min: 2, max: 4 }, group: 20, initiatives: { min: 2, max: 12 }, perPeriod: 5, title: 24,
});

export const systemInstruction =
  `Show a roadmap as ${LIMITS.periods.min} to ${LIMITS.periods.max} periods standing as touching floor tiles in one row, each holding its initiatives as equal blocks stacked in one column, so the reader sees how many initiatives each period carries and which streams it comes from. ` +
  "Suits a product roadmap by quarter, a Now / Next / Later plan, a marketing calendar by half-year or an operations plan by phase. " +
  `Give periods in order as short labels of 1–${LIMITS.period} characters of one kind, such as Q1 2026, H2 2026, Now, Next or Later. ` +
  `Give groups as the ${LIMITS.groups.min}–${LIMITS.groups.max} streams the work belongs to, such as teams, themes or products, each with a distinct name of 1–${LIMITS.group} characters. ` +
  `Give ${LIMITS.initiatives.min}–${LIMITS.initiatives.max} initiatives, each with a specific title of 1–${LIMITS.title} characters, its group written exactly as a group name and its period written exactly as one of the periods; every group has at least one initiative and a period holds at most ${LIMITS.perPeriod}. ` +
  "List each period's initiatives in the request's order; the first stands at the bottom. A period may hold none. Keep every supplied period and assignment; never move work to another period, invent dates or split one initiative across periods. " +
  presentationInstruction("that names the roadmap");

const groupProperties = { name: { type: "string", minLength: 1, maxLength: LIMITS.group } };
const initiativeProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  group: { type: "string", minLength: 1, maxLength: LIMITS.group },
  period: { type: "string", minLength: 1, maxLength: LIMITS.period },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "string", minLength: 1, maxLength: LIMITS.period } },
    groups: {
      type: "array",
      minItems: LIMITS.groups.min,
      maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] },
    },
    initiatives: {
      type: "array",
      minItems: LIMITS.initiatives.min,
      maxItems: LIMITS.initiatives.max,
      items: { type: "object", additionalProperties: false, properties: initiativeProperties, required: ["title", "group", "period"] },
    },
  },
  required: ["periods", "groups", "initiatives"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validGroup(group, index) {
  const field = `groups[${index}]`;
  requireKnownFields(group, field, groupProperties);
  return { name: requiredExactText(group.name, `${field}.name`, { max: LIMITS.group }) };
}

function validInitiative(initiative, index, { periods, groupNames }) {
  const field = `initiatives[${index}]`;
  requireObject(initiative, field);
  requireKnownFields(initiative, field, initiativeProperties);
  const valid = {
    title: requiredExactText(initiative.title, `${field}.title`, { max: LIMITS.title }),
    group: requiredExactText(initiative.group, `${field}.group`, { max: LIMITS.group }),
    period: requiredExactText(initiative.period, `${field}.period`, { max: LIMITS.period }),
  };
  if (!groupNames.includes(valid.group)) throw new TypeError(`${field}.group must be one of the groups (${groupNames.join(", ")})`);
  if (!periods.includes(valid.period)) throw new TypeError(`${field}.period must be one of the periods (${periods.join(", ")})`);
  return valid;
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireDistinctText(periods, "periods");
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map(validGroup);
  const groupNames = groups.map((group) => group.name);
  requireDistinctText(groupNames, "group names");
  const initiatives = requireList(value.initiatives, "initiatives", { ...LIMITS.initiatives, noun: "initiatives" })
    .map((initiative, index) => validInitiative(initiative, index, { periods, groupNames }));
  for (const period of periods) {
    requireList(initiatives.filter((initiative) => initiative.period === period), `initiatives in ${period}`, { max: LIMITS.perPeriod, noun: "initiatives" });
  }
  for (const name of groupNames) {
    requireList(initiatives.filter((initiative) => initiative.group === name), `initiatives in group ${name}`, { min: 1, max: LIMITS.initiatives.max, noun: "initiatives" });
  }
  return { ...presentationText(value), periods, groups, initiatives };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPeriodTileStacks(parameters, measureText, options);
  return {
    body: React.createElement(PeriodTileStacksBody, { layout, groupCount: parameters.groups.length, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
