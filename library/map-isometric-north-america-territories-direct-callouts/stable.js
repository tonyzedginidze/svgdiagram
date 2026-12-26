import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctIdentifiers,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { MAP_COUNTRIES } from "./geography.js";
import { TerritoryMapBody, layoutTerritoryMap } from "./map-isometric-north-america-territories-direct-callouts.jsx";

export const id = "map-isometric-north-america-territories-direct-callouts";
const countryIds = MAP_COUNTRIES.map(({ id }) => id);
const entryProperties = {
  id: { type: "string", enum: countryIds },
  description: { type: "string", minLength: 1, maxLength: 36 },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entries: {
      type: "array", minItems: 3, maxItems: 3,
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["id", "description"] },
    },
  },
  required: ["entries"],
};

export const systemInstruction = `Show a familiar North American business-coverage map with fixed real Canada, United States of America and Mexico outlines. Suitable for sales partnerships, recruiting coverage and distribution presence. entries contains exactly three country records, each with an exact supported id CAN, USA or MEX, each once, and a full supplied description up to 36 characters holding one short business fact. Never fuzzy-match country names or invent missing facts, locations, counts, routes, scores, dates or geographic geometry. Preserve source record order and exact country-to-fact ownership. The fixed generalized Natural Earth 110m basemap retains all 41 source country polygons, including its Alaska, Hawaii and Canadian island pieces, in their actual positions; no mainland crop, inset or enlarged island is implied. Uniform shallow thickness and categorical country colors carry no business quantity. ${presentationInstruction("that names the market coverage")}`;

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", { min: 3, max: 3, noun: "supported country records" }).map((entry, index) => {
    const field = `entries[${index}]`;
    requireKnownFields(entry, field, entryProperties);
    const id = requiredExactText(entry.id, `${field}.id`, { min: 3, max: 3 });
    if (!countryIds.includes(id)) throw new TypeError(`${field}.id must exactly match CAN, USA or MEX`);
    return { id, description: requiredText(entry.description, `${field}.description`, { max: 36 }) };
  });
  requireDistinctIdentifiers(entries.map(({ id }) => id), "Country identities");
  return { ...presentationText(value), entries };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTerritoryMap(parameters, measureText, options, localize);
  return { body: React.createElement(TerritoryMapBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
