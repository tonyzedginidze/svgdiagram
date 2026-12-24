import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { CirclePackingBody, layoutCirclePacking } from "./circle-packing-nested-group-rings.jsx";

const GROUPS = Object.freeze({ min: 2, max: 6 });
const PARTS = Object.freeze({ min: 3, max: 30, perGroup: 8 });
const TEXT = Object.freeze({ name: 20, label: 24, prefix: 3, suffix: 12 });

export const id = "circle-packing-nested-group-rings";
export const systemInstruction = `Show one whole split into ${GROUPS.min} to ${GROUPS.max} groups and their parts as a circle packing: each group is a ring holding its parts as touching circles, every circle's area exactly proportional to its amount on one scale, so parts compare across groups as well as within them. Suits a budget by department and team, revenue by region and product, headcount by function and squad, or emissions by sector and source. Give groups, each with a distinct name of 1 to ${TEXT.name} characters. Give ${PARTS.min} to ${PARTS.max} parts, at most ${PARTS.perGroup} per group and at least one in every group; each part has a label of 1 to ${TEXT.label} characters (distinct across all parts), group (exactly one group's name) and value (an amount above zero). All values share one unit: an optional prefix of 1 to ${TEXT.prefix} characters (such as $) and an optional suffix of 1 to ${TEXT.suffix} characters (such as M or hours). Omit prefix and suffix when the request gives none; never send empty text. Amounts add up to one meaningful whole and come only from the request; never invent or round them, and never give group totals, which the chart derives. When the request has more groups or parts than fit, combine the smallest into one part whose label says what it combines (such as Other teams), with their exact sum, rather than dropping any supplied amount; otherwise never add an Other part. The circles are placed by the packing, so their positions carry no meaning. ${presentationInstruction("that names the whole")}`;

const GROUP_PROPERTIES = { name: { type: "string", minLength: 1, maxLength: TEXT.name } };
const PART_PROPERTIES = {
  label: { type: "string", minLength: 1, maxLength: TEXT.label },
  group: { type: "string", minLength: 1, maxLength: TEXT.name },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: GROUPS.min,
      maxItems: GROUPS.max,
      items: { type: "object", additionalProperties: false, properties: GROUP_PROPERTIES, required: ["name"] },
    },
    parts: {
      type: "array",
      minItems: PARTS.min,
      maxItems: PARTS.max,
      items: { type: "object", additionalProperties: false, properties: PART_PROPERTIES, required: ["label", "group", "value"] },
    },
    prefix: { type: "string", minLength: 1, maxLength: TEXT.prefix },
    suffix: { type: "string", minLength: 1, maxLength: TEXT.suffix },
  },
  required: ["groups", "parts"],
};

export const options = {
  colors: { ...PLOT_STYLE_OPTIONS.colors, default: "palette" },
  palette: PLOT_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { min: GROUPS.min, max: GROUPS.max, noun: "groups" }).map((group, index) => {
    requireObject(group, `groups[${index}]`);
    requireKnownFields(group, `groups[${index}]`, GROUP_PROPERTIES);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: TEXT.name }) };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  const names = new Set(groups.map((group) => group.name));
  const parts = requireList(value.parts, "parts", { min: PARTS.min, max: PARTS.max, noun: "parts" }).map((part, index) => {
    const field = `parts[${index}]`;
    requireObject(part, field);
    requireKnownFields(part, field, PART_PROPERTIES);
    const group = requiredExactText(part.group, `${field}.group`, { max: TEXT.name });
    if (!names.has(group)) throw new TypeError(`${field}.group must be exactly one group's name: ${[...names].join(", ")}`);
    const amount = requiredNumber(part.value, `${field}.value`, { min: 0 });
    if (amount === 0) throw new TypeError(`${field}.value must be above zero`);
    return { label: requiredText(part.label, `${field}.label`, { max: TEXT.label }), group, value: amount };
  });
  requireDistinctText(parts.map((part) => part.label), "parts[].label");
  for (const group of groups) {
    const count = parts.filter((part) => part.group === group.name).length;
    if (!count) throw new TypeError(`Group "${group.name}" needs at least one part`);
    if (count > PARTS.perGroup) throw new TypeError(`Group "${group.name}" has ${count} parts; a group holds at most ${PARTS.perGroup}`);
  }
  requiredNumber(sumAmounts(parts.map((part) => part.value)), "parts total");
  const prefix = optionalUnit(value.prefix, "prefix", { max: TEXT.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: TEXT.suffix });
  return {
    ...presentationText(value),
    groups,
    parts,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutCirclePacking(parameters, measureText, localize);
  return {
    body: React.createElement(CirclePackingBody, { layout, options: chosen }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
