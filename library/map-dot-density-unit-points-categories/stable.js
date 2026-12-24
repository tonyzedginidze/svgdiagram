import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, GEOGRAPHIC_FEATURES, LOCATED_NODE_TEXT, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { DotDensityBody, dotCapacity, layoutDotDensity } from "./map-dot-density-unit-points-categories.jsx";

export const id = "map-dot-density-unit-points-categories";

const STATES = GEOGRAPHIC_FEATURES.unitedStates;
const LIMITS = Object.freeze({ nodes: [3, STATES.length], series: [1, 3], seriesName: 20, dots: 1200, unitValue: 1e9 });

export const systemInstruction = `Show how a counted population spreads across US states as a dot-density map: every state with a count is filled with that many unit dots, each dot standing for the same stated number of units and placed evenly inside the state's outline, the dots optionally colored by up to ${LIMITS.series[1]} categories, with a key and the five states holding the most listed beside the map. Suits customers, installed devices, stores, members, patients or visits by state.
Give unit, the plural noun for what is counted, 1 to ${LOCATED_NODE_TEXT.unit} characters, such as customers or devices, and unitValue, the whole number of units one dot stands for, chosen so every value is a whole number of dots and all states together draw at most ${LIMITS.dots} dots: values 4200 and 700 with unitValue 100 draw 42 and 7 dots. Small states hold few dots, so choose unitValue large enough that each state's dots fit; the validator names a state that cannot hold its count.
Give ${LIMITS.series[0]} to ${LIMITS.series[1]} series, the categories the dots are colored by, in the supplied order, each with a distinct name of 1 to ${LIMITS.seriesName} characters; give one series when the counts are not split.
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one per state the request gives a count for, each with id, the state's two-letter postal code in capitals (such as CA, TX, NY, or DC for the District of Columbia), and values, one supplied whole count of zero or more per series in series order, each a multiple of unitValue. Every state appears at most once. Totals are derived from the values. Counts come only from the request: never invent, estimate, round or rescale them, and leave out every state the request gives no count for, which the map then shows as having no value rather than zero. ${presentationInstruction("that names what is counted across the states")}`;

const seriesProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.seriesName },
};
const nodeProperties = {
  id: { type: "string", enum: STATES.map((state) => state.id) },
  values: {
    type: "array", minItems: LIMITS.series[0], maxItems: LIMITS.series[1], description: "One supplied whole count per series, in series order, each a multiple of unitValue.",
    items: { type: "integer", minimum: 0 },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LOCATED_NODE_TEXT.unit, description: "Plural noun for what is counted, such as customers." },
    unitValue: { type: "number", minimum: 1, maximum: LIMITS.unitValue, description: `Whole number of units one dot stands for; every value is a whole number of dots, at most ${LIMITS.dots} dots in all.` },
    series: {
      type: "array", minItems: LIMITS.series[0], maxItems: LIMITS.series[1], description: "Dot categories, in the supplied order.",
      items: { type: "object", additionalProperties: false, properties: seriesProperties, required: ["name"] },
    },
    nodes: {
      type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1],
      items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "values"] },
    },
  },
  required: ["unit", "unitValue", "series", "nodes"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validSeries(entry, index) {
  const path = `series[${index}]`;
  requireObject(entry, path);
  requireKnownFields(entry, path, seriesProperties);
  return { name: requiredText(entry.name, `${path}.name`, { max: LIMITS.seriesName }) };
}

function validNode(node, index, { seriesCount, unitValue }) {
  const path = `nodes[${index}]`;
  requireObject(node, path);
  requireKnownFields(node, path, nodeProperties);
  const code = requiredExactText(node.id, `${path}.id`, { max: 2 });
  const state = STATES.find((entry) => entry.id === code);
  if (!state) throw new TypeError(`${path}.id must be a two-letter US postal code in capitals, such as CA or DC`);
  const values = requireList(node.values, `${path}.values`, { min: seriesCount, max: seriesCount, noun: "values, one per series" }).map((value, position) => {
    const count = requiredNumber(value, `${path}.values[${position}]`, { min: 0, integer: true });
    if (count % unitValue) throw new TypeError(`${path}.values[${position}] ${count} is not a whole number of dots at ${unitValue} per dot`);
    return count;
  });
  const dots = sumAmounts(values) / unitValue, capacity = dotCapacity(code);
  if (dots > capacity) throw new TypeError(`${path} (${state.name}) needs ${dots} dots but the state holds ${capacity} at this map's scale; give a larger unitValue`);
  return { id: code, values };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LOCATED_NODE_TEXT.unit });
  const unitValue = requiredNumber(value.unitValue, "unitValue", { min: 1, max: LIMITS.unitValue, integer: true });
  const series = requireList(value.series, "series", { min: LIMITS.series[0], max: LIMITS.series[1], noun: "series" }).map(validSeries);
  requireDistinctText(series.map((entry) => entry.name), "series names");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "states" }).map((node, index) => validNode(node, index, { seriesCount: series.length, unitValue }));
  if (new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new TypeError("Every state may appear only once");
  const dots = sumAmounts(nodes.flatMap((node) => node.values)) / unitValue;
  if (dots < 1) throw new TypeError("The counts draw no dots; give at least one nonzero count");
  if (dots > LIMITS.dots) throw new TypeError(`The counts draw ${dots} dots, above ${LIMITS.dots}; give a larger unitValue`);
  return { ...presentationText(value), unit, unitValue, series, nodes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDotDensity(parameters, measureText, options, localize);
  return {
    body: React.createElement(DotDensityBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
