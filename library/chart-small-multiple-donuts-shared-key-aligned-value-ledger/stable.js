import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requirePercentageTotal,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { SmallMultipleDonutsBody, layoutSmallMultipleDonuts } from "./chart-small-multiple-donuts-shared-key-aligned-value-ledger.jsx";

export const id = "chart-small-multiple-donuts-shared-key-aligned-value-ledger";

const LIMITS = Object.freeze({ segments: { min: 2, max: 6 }, groups: { min: 3, max: 6 }, label: 24, name: 20, prefix: 3, suffix: 12, totalLabel: 16 });

export const systemInstruction = `Show how three to six groups split into the same two to six parts as a row of equal donuts, one per group, with one shared key of the parts down the side and every exact amount aligned under its group's donut, such as channel mix by region, spend mix by department, device mix by year, or headcount mix by office.
Give segments, two to six, each with a distinct label of 1 to ${LIMITS.label} characters, in the supplied order; every donut draws them in that order and colour, clockwise from the top. Give groups, three to six, in the supplied order, each with a distinct name of 1 to ${LIMITS.name} characters and values: exactly one finite amount of zero or more per segment, in the segments' order, with a total above zero. Every amount is one quantity in one unit. Optional focus is the exact label of one segment the request singles out; each donut's centre then shows that segment's rounded share of its group, so groups compare on it. Without focus, each centre shows the group's largest share and names that segment. Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied common unit or magnitude. When the values are percentages, give the suffix %, make each group's values total exactly 100, and give no prefix or totalLabel. Optional totalLabel of 1 to ${LIMITS.totalLabel} characters names each group's sum, shown under the amounts, only for amounts that add up meaningfully, such as money or counts. Keep zero amounts. Never invent, round or estimate numbers, reorder parts, or add an Other part.
${presentationInstruction("that names the comparison")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const segmentProperties = { label: text(LIMITS.label) };
const groupProperties = {
  name: text(LIMITS.name),
  values: { type: "array", minItems: LIMITS.segments.min, maxItems: LIMITS.segments.max, items: { type: "number", minimum: 0 } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    focus: text(LIMITS.label),
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    totalLabel: text(LIMITS.totalLabel),
    segments: {
      type: "array",
      minItems: LIMITS.segments.min,
      maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label"] },
    },
    groups: {
      type: "array",
      minItems: LIMITS.groups.min,
      maxItems: LIMITS.groups.max,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "values"] },
    },
  },
  required: ["segments", "groups"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "parts" }).map((segment, index) => {
    const field = `segments[${index}]`;
    requireKnownFields(segment, field, segmentProperties);
    return { label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }) };
  });
  requireDistinctText(segments.map((segment) => segment.label), "segment labels");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const totalLabel = optionalText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel });
  const percentages = suffix === "%";
  if (percentages && prefix !== undefined) throw new TypeError("percentage values must omit a currency prefix");
  if (percentages && totalLabel !== undefined) throw new TypeError("percentage values must omit totalLabel; every group totals 100");
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map((group, index) => {
    const field = `groups[${index}]`;
    requireKnownFields(group, field, groupProperties);
    const values = requireList(group.values, `${field}.values`, { min: segments.length, max: segments.length, noun: "amounts, one per segment" })
      .map((amount, position) => requiredNumber(amount, `${field}.values[${position}]`, { min: 0 }));
    const total = sumAmounts(values);
    if (!Number.isFinite(total)) throw new TypeError(`${field}.values must sum to a finite total; give the amounts in a larger unit`);
    if (!(total > 0)) throw new TypeError(`${field}.values must total more than zero; a group with nothing in it has no split to draw`);
    if (percentages) requirePercentageTotal(values, `${field}.values`);
    return { name: requiredText(group.name, `${field}.name`, { max: LIMITS.name }), values };
  });
  requireDistinctText(groups.map((group) => group.name), "group names");
  let focus;
  if (value.focus !== undefined) {
    focus = requiredExactText(value.focus, "focus", { max: LIMITS.label });
    if (!segments.some((segment) => segment.label === focus)) throw new TypeError(`focus must be the exact label of one segment; "${focus}" is not one`);
  }
  return {
    ...presentationText(value),
    ...(focus !== undefined && { focus }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    ...(totalLabel !== undefined && { totalLabel }),
    segments,
    groups,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSmallMultipleDonuts(chart, measureText, options, localize);
  return { body: React.createElement(SmallMultipleDonutsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
