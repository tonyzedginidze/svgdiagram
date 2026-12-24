import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { MarbleJarsBody, layoutMarbleJars } from "./chart-marble-jars-counted-category-mix.jsx";

export const id = "chart-marble-jars-counted-category-mix";

const LIMITS = Object.freeze({
  groups: [2, 5], series: [1, 4], marbles: [12, 60], name: 24, seriesName: 24, description: 64, unit: 20, markValue: 1e9,
});

export const systemInstruction = `Compare a few counts that share one capacity as ${LIMITS.groups[0]} to ${LIMITS.groups[1]} identical glass jars side by side: each jar is one named group holding exactly as many marbles as its count, packed from the bottom, the marbles colored by up to ${LIMITS.series[1]} categories so each jar's mix can be counted, with empty sockets for the capacity left. Use it for team allocation against a headcount cap, customer segments by region against a quota, votes per option against the seats available, or seats filled per cohort.
Give unit, the plural noun for what is counted, 1 to ${LIMITS.unit} characters, such as seats, votes or customers. Give capacity, the supplied whole number every jar holds when full, and markValue, the whole number of units one marble stands for (1 when each marble is one unit); capacity divided by markValue must be a whole number from ${LIMITS.marbles[0]} to ${LIMITS.marbles[1]}.
Give ${LIMITS.series[0]} to ${LIMITS.series[1]} series, the categories the marbles are colored by, in the supplied order, each with a distinct name of 1 to ${LIMITS.seriesName} characters; the first fills the bottom of every jar. Give one series when the counts are not split.
Give groups, the jars in the supplied order, each with a distinct name of 1 to ${LIMITS.name} characters, values, one supplied whole count of zero or more per series in series order, each a multiple of markValue, totalling at most capacity, and optionally a description of 1 to ${LIMITS.description} characters saying specifically what stands behind the count; give a description for every group or for none. Totals are derived from the values. Use only supplied numbers; never invent, estimate, round or rescale them.
${presentationInstruction("that names the counts being compared")}`;

const seriesProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.seriesName },
};
const groupProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  values: {
    type: "array", minItems: LIMITS.series[0], maxItems: LIMITS.series[1], description: "One supplied whole count per series, in series order.",
    items: { type: "integer", minimum: 0 },
  },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as seats." },
    capacity: { type: "integer", minimum: LIMITS.marbles[0], description: "Supplied whole number every jar holds when full; every group's total is at most this." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Units one marble stands for; capacity / markValue is a whole number from ${LIMITS.marbles[0]} to ${LIMITS.marbles[1]}.` },
    series: {
      type: "array", minItems: LIMITS.series[0], maxItems: LIMITS.series[1], description: "Marble categories; the first fills the bottom of every jar.",
      items: { type: "object", additionalProperties: false, properties: seriesProperties, required: ["name"] },
    },
    groups: {
      type: "array", minItems: LIMITS.groups[0], maxItems: LIMITS.groups[1], description: "The jars, in the supplied order.",
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name", "values"] },
    },
  },
  required: ["unit", "capacity", "markValue", "series", "groups"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSeries(entry, index) {
  const path = `series[${index}]`;
  requireObject(entry, path);
  requireKnownFields(entry, path, seriesProperties);
  return { name: requiredText(entry.name, `${path}.name`, { max: LIMITS.seriesName }) };
}

function validGroup(group, index, { seriesCount, capacity, markValue }) {
  const path = `groups[${index}]`;
  requireObject(group, path);
  requireKnownFields(group, path, groupProperties);
  const values = requireList(group.values, `${path}.values`, { min: seriesCount, max: seriesCount, noun: "values, one per series" }).map((value, position) => {
    const count = requiredNumber(value, `${path}.values[${position}]`, { min: 0, integer: true });
    if (count % markValue) throw new TypeError(`${path}.values[${position}] ${count} is not a whole number of marbles at ${markValue} per marble`);
    return count;
  });
  const total = sumAmounts(values);
  if (total > capacity) throw new TypeError(`${path} totals ${total}, above capacity ${capacity}; give a capacity at least as large as every group's total`);
  const description = optionalText(group.description, `${path}.description`, { max: LIMITS.description });
  return { name: requiredText(group.name, `${path}.name`, { max: LIMITS.name }), values, ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const capacity = requiredNumber(value.capacity, "capacity", { min: LIMITS.marbles[0], integer: true });
  if (capacity % markValue) throw new TypeError(`capacity ${capacity} is not a whole number of marbles at ${markValue} per marble; choose a markValue that divides it exactly`);
  const marbles = capacity / markValue;
  if (marbles < LIMITS.marbles[0] || marbles > LIMITS.marbles[1]) {
    throw new TypeError(`capacity / markValue gives ${marbles} marbles per jar; choose a markValue that gives ${LIMITS.marbles[0]} to ${LIMITS.marbles[1]}`);
  }
  const series = requireList(value.series, "series", { min: LIMITS.series[0], max: LIMITS.series[1], noun: "series" }).map(validSeries);
  requireDistinctText(series.map((entry) => entry.name), "series names");
  const groups = requireList(value.groups, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" })
    .map((group, index) => validGroup(group, index, { seriesCount: series.length, capacity, markValue }));
  requireDistinctText(groups.map((group) => group.name), "group names");
  requireAllOrNone(groups, "description", "Give a description for every group or for none");
  return { ...presentationText(value), unit, capacity, markValue, series, groups };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMarbleJars(parameters, measureText, options, localize);
  return { body: React.createElement(MarbleJarsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
