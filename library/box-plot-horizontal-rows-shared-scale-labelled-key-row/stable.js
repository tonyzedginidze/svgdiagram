import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredNumber, requiredText, optionalUnit,
} from "svgdiagram-ai/kit";
import { BoxPlotBody, layoutBoxPlot } from "./box-plot-horizontal-rows-shared-scale-labelled-key-row.jsx";

export const id = "box-plot-horizontal-rows-shared-scale-labelled-key-row";

const LIMITS = Object.freeze({ groups: { min: 3, max: 7 }, name: 28, valueLabel: 28, prefix: 3, suffix: 12 });
const PARTS = Object.freeze(["start", "lowerQuartile", "median", "upperQuartile", "end"]);

export const systemInstruction = `Compare how values spread across ${LIMITS.groups.min}–${LIMITS.groups.max} groups as a box plot: one horizontal row per group on one shared scale, with a line from the group's lowest to its highest value, a box over its middle half and a mark at its median, and a key that names the five parts in plain words. It suits delivery times by region, salaries by level, deal sizes by segment, response times by team, or scores by class.
valueLabel, at most ${LIMITS.valueLabel} characters, names the measured quantity (such as Days to deliver). Each group has a distinct name of at most ${LIMITS.name} characters and five numbers in one common unit: start (the lowest value), lowerQuartile (the 25th percentile), median, upperQuartile (the 75th percentile) and end (the highest value), with start ≤ lowerQuartile ≤ median ≤ upperQuartile ≤ end. Give prefix (at most ${LIMITS.prefix} characters, such as $) and suffix (at most ${LIMITS.suffix} characters, such as days, % or k) only when the request states the unit; otherwise omit them. Keep the supplied group order. Never invent or estimate any of the five numbers: every number comes from the request. ${presentationInstruction("that names the compared spread")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const groupProperties = { name: text(LIMITS.name), ...Object.fromEntries(PARTS.map((part) => [part, { type: "number" }])) };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: text(LIMITS.valueLabel),
    groups: { type: "array", minItems: LIMITS.groups.min, maxItems: LIMITS.groups.max, items: { type: "object", properties: groupProperties, required: ["name", ...PARTS], additionalProperties: false } },
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
  },
  required: ["valueLabel", "groups"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map((group, i) => {
    const field = `groups[${i}]`;
    requireObject(group, field);
    requireKnownFields(group, field, groupProperties);
    const amounts = PARTS.map((part) => requiredNumber(group[part], `${field}.${part}`));
    if (amounts.some((amount, j) => j > 0 && amount < amounts[j - 1])) throw new TypeError(`${field} needs ${PARTS.join(" ≤ ")}; got ${amounts.join(", ")}`);
    return { name: requiredText(group.name, `${field}.name`, { max: LIMITS.name }), ...Object.fromEntries(PARTS.map((part, j) => [part, amounts[j]])) };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), valueLabel, groups, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBoxPlot(parameters, measureText, options, localize);
  return { body: React.createElement(BoxPlotBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
