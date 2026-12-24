import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { SteppedSunburstBody, layoutSteppedSunburst } from "./chart-sunburst-isometric-stepped-rings-group-tier-part-labels.jsx";

const GROUPS = Object.freeze({ min: 2, max: 6 });
const SEGMENTS = Object.freeze({ min: 3, max: 14, perGroup: 4 });
const TEXT = Object.freeze({ name: 24, label: 24, prefix: 3, suffix: 12, totalLabel: 16 });

export const id = "chart-sunburst-isometric-stepped-rings-group-tier-part-labels";
export const systemInstruction = `Show one whole split into ${GROUPS.min}–${GROUPS.max} ordered groups and their parts as a stepped, projected two-ring sunburst on a round plinth: the taller inner ring's sectors are the groups, each sweeping the sum of its parts, and the lower outer ring splits every group into its parts, each sweeping an angle exactly proportional to its amount, clockwise from the back. Suits revenue by region and country, a budget by department and line item, headcount by function and team, or traffic by channel and source. Give groups in reading order, each with a distinct name of 1–${TEXT.name} characters. Give ${SEGMENTS.min}–${SEGMENTS.max} segments, at most ${SEGMENTS.perGroup} per group and at least one in every group, listed group by group in the groups' order; each segment has a label of 1–${TEXT.label} characters (distinct across all segments), group (exactly one group's name) and value (a positive amount). All values share one quantity and unit: an optional prefix of 1–${TEXT.prefix} characters (such as $) and an optional suffix of 1–${TEXT.suffix} characters (such as M or hours). Optional totalLabel of 1–${TEXT.totalLabel} characters names the grand total shown in the center. Amounts come only from the request; never invent, round or reorder them, and never add an Other segment. ${presentationInstruction("that names the whole")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: GROUPS.min,
      maxItems: GROUPS.max,
      items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: TEXT.name } }, required: ["name"] },
    },
    segments: {
      type: "array",
      minItems: SEGMENTS.min,
      maxItems: SEGMENTS.max,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: TEXT.label },
          group: { type: "string", minLength: 1, maxLength: TEXT.name },
          value: { type: "number", exclusiveMinimum: 0 },
        },
        required: ["label", "group", "value"],
      },
    },
    prefix: { type: "string", minLength: 1, maxLength: TEXT.prefix },
    suffix: { type: "string", minLength: 1, maxLength: TEXT.suffix },
    totalLabel: { type: "string", minLength: 1, maxLength: TEXT.totalLabel },
  },
  required: ["groups", "segments"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  const groups = requireList(value.groups, "groups", { min: GROUPS.min, max: GROUPS.max, noun: "groups" }).map((group, index) => {
    requireObject(group, `groups[${index}]`);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: TEXT.name }) };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  const order = new Map(groups.map((group, index) => [group.name, index]));
  let lastGroup = 0;
  const segments = requireList(value.segments, "segments", { min: SEGMENTS.min, max: SEGMENTS.max, noun: "segments" }).map((segment, index) => {
    const field = `segments[${index}]`;
    requireObject(segment, field);
    const group = requiredExactText(segment.group, `${field}.group`, { max: TEXT.name });
    if (!order.has(group)) throw new TypeError(`${field}.group must be exactly one group's name: ${[...order.keys()].join(", ")}`);
    if (order.get(group) < lastGroup) throw new TypeError(`${field} belongs to "${group}"; list segments group by group in the groups' order`);
    lastGroup = order.get(group);
    const amount = requiredNumber(segment.value, `${field}.value`, { min: 0 });
    if (!(amount > 0)) throw new TypeError(`${field}.value must be above zero`);
    return { label: requiredText(segment.label, `${field}.label`, { max: TEXT.label }), group, value: amount };
  });
  requireDistinctText(segments.map((segment) => segment.label), "segments[].label");
  for (const group of groups) {
    const members = segments.filter((segment) => segment.group === group.name);
    if (!members.length) throw new TypeError(`Group "${group.name}" needs at least one segment`);
    if (members.length > SEGMENTS.perGroup) throw new TypeError(`Group "${group.name}" has ${members.length} segments; a group holds at most ${SEGMENTS.perGroup}`);
  }
  requiredNumber(sumAmounts(segments.map((segment) => segment.value)), "segments total");
  const fields = {};
  for (const key of ["prefix", "suffix", "totalLabel"]) {
    const text = (key === "totalLabel" ? optionalText : optionalUnit)(value[key], key, { max: TEXT[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), groups, segments, ...fields };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSteppedSunburst(parameters, measureText, options, localize);
  return { body: React.createElement(SteppedSunburstBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
