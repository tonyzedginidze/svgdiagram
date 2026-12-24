import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, GEOGRAPHIC_FEATURES, LOCATED_VALUE_PROPERTIES, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  requireList, requiredExactText, requiredNumber, validLocatedValueLabels,
} from "svgdiagram-ai/kit";
import { PrismMapBody, layoutPrismMap } from "./map-prism-countries-height-shade-values.jsx";

export const id = "map-prism-countries-height-shade-values";

const COUNTRIES = GEOGRAPHIC_FEATURES.world;
const LIMITS = Object.freeze({ nodes: [2, 12], value: 1000000000 });

const nodeProperties = {
  id: { type: "string", enum: COUNTRIES.map((country) => country.id) },
  value: { type: "number", minimum: 0, maximum: LIMITS.value },
};

export const systemInstruction = `Compare one supplied amount across the neighboring countries of one region on a raised map: every country with a value stands as a solid as tall as its value, shaded on one ramp from the lowest to the highest, with the countries around them lying flat. Suits sales, users, capacity or spending by country within Europe, Southeast Asia, South America or any one region.
Give valueLabel of 1–${LOCATED_VALUE_PROPERTIES.valueLabel.maxLength} characters naming what the values measure (such as Electric cars sold) and unit of 1–${LOCATED_VALUE_PROPERTIES.unit.maxLength} characters naming the unit the numbers are in (such as thousands, EUR m or GWh). Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one per country the request gives a value for, each with id, the country's three-letter ISO code in capitals (such as DEU, FRA, GBR, ESP), and value, the supplied nonnegative amount up to ${LIMITS.value.toLocaleString("en-US")}. Every country appears at most once and all belong to one region of the world, since the map frames exactly the supplied countries. Values come only from the request: never invent, estimate, round or rescale them, and leave out every country the request gives no value for. ${presentationInstruction("that names what is compared and the region")}`;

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
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "countries" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    const code = requiredExactText(node.id, `${field}.id`, { max: 3 });
    if (!COUNTRIES.some((country) => country.id === code)) throw new TypeError(`${field}.id must be a three-letter ISO country code in capitals that the map holds, such as DEU or FRA`);
    return { id: code, value: requiredNumber(node.value, `${field}.value`, { min: 0, max: LIMITS.value }) };
  });
  if (new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new TypeError("Every country may appear only once");
  return { ...presentationText(value), ...validLocatedValueLabels(value), nodes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPrismMap(parameters, measureText, options, localize);
  return {
    body: React.createElement(PrismMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
