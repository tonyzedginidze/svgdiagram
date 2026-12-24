import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, GEOGRAPHIC_FEATURES, LOCATED_VALUE_PROPERTIES, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  requireList, requiredExactText, requiredNumber, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { StateValuesBody, layoutStateValues } from "./map-us-states-shaded-values-ranked-ledger.jsx";

export const id = "map-us-states-shaded-values-ranked-ledger";

const STATES = GEOGRAPHIC_FEATURES.unitedStates;
const LIMITS = Object.freeze({ nodes: [3, STATES.length], value: 1000000000 });

const nodeProperties = {
  id: { type: "string", enum: STATES.map((state) => state.id) },
  value: { type: "number", minimum: 0, maximum: LIMITS.value },
};

export const systemInstruction = `Compare one supplied amount across US states on a map: every state with a value is shaded on one ramp from the lowest to the highest value, and the five highest are listed beside the map. Suits customers, stores, sales, rates or survey results by state.
Give valueLabel of 1–${LOCATED_VALUE_PROPERTIES.valueLabel.maxLength} characters naming what the values measure (such as Active customers) and unit of 1–${LOCATED_VALUE_PROPERTIES.unit.maxLength} characters naming the unit the numbers are in (such as thousands, stores or %). Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one per state the request gives a value for, each with id, the state's two-letter postal code in capitals (such as CA, TX, NY, or DC for the District of Columbia), and value, the supplied nonnegative amount up to ${LIMITS.value.toLocaleString("en-US")}. Every state appears at most once. Values come only from the request: never invent, estimate, round or rescale them, and leave out every state the request gives no value for, which the map then shows as having no value rather than zero. ${presentationInstruction("that names what is compared across the states")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...LOCATED_VALUE_PROPERTIES,
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "value"] } },
  },
  required: ["valueLabel", "unit", "nodes"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "states" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    const code = requiredExactText(node.id, `${field}.id`, { max: 2 });
    if (!STATES.some((state) => state.id === code)) throw new TypeError(`${field}.id must be a two-letter US postal code in capitals, such as CA or DC`);
    return { id: code, value: requiredNumber(node.value, `${field}.value`, { min: 0, max: LIMITS.value }) };
  });
  if (new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new TypeError("Every state may appear only once");
  return { ...presentationText(value), ...validLocatedValueLabels(value), nodes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStateValues(parameters, measureText, options, localize);
  return {
    body: React.createElement(StateValuesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
