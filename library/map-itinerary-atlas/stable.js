import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields,
  decimalIntegerGrid, requiredNumber, requiredText, requireList,
} from "svgdiagram-ai/kit";
import { ItineraryAtlasBody, layoutItineraryAtlas } from "./map-itinerary-atlas.jsx";

export const id = "map-itinerary-atlas";
const LIMITS = { min: 2, max: 4, noun: "stops" };
const LABEL_MAX = 24;
const fields = {
  label: { type: "string", minLength: 1, maxLength: LABEL_MAX },
  latitude: { type: "number", minimum: -90, maximum: 90 },
  longitude: { type: "number", minimum: -180, maximum: 180 },
};
export const systemInstruction = `Show an ordered itinerary with one orthographic globe centered on each successive great-circle connection. It suits proposed journeys, field sampling routes and multi-stop site visits. Give ${LIMITS.min}–${LIMITS.max} nodes in travel order, each with a label up to ${LABEL_MAX} characters and its latitude (-90 to 90) and longitude (-180 to 180) in decimal degrees. Preserve supplied coordinates or use the established coordinates of an unambiguously named place. Consecutive positions must differ and cannot lie exactly opposite each other on the globe. Revisits and repeated place names remain in the supplied sequence. Great-circle arcs show the geographic sequence without claiming traveled tracks, distances or times. Never infer, reorder or omit a stop. ${presentationInstruction("that names the itinerary")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, nodes: { type: "array", minItems: LIMITS.min, maxItems: LIMITS.max, items: { type: "object", additionalProperties: false, properties: fields, required: Object.keys(fields) } } },
  required: ["nodes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", LIMITS).map((node, i) => {
    const field = `nodes[${i}]`;
    requireKnownFields(node, field, fields);
    return {
      label: requiredText(node.label, field + ".label", { max: LABEL_MAX }),
      latitude: requiredNumber(node.latitude, field + ".latitude", { min: -90, max: 90 }),
      longitude: requiredNumber(node.longitude, field + ".longitude", { min: -180, max: 180 }),
    };
  });
  for (const [index, from] of nodes.slice(0, -1).entries()) {
    const to = nodes[index + 1];
    const { values: [fromLat, toLat, fromLon, toLon, rightAngle, halfTurn, fullTurn] } =
      decimalIntegerGrid([from.latitude, to.latitude, from.longitude, to.longitude, 90, 180, 360]);
    const fromPole = fromLat === rightAngle || fromLat === -rightAngle;
    const sameLongitude = fromLon === toLon || fromLon - toLon === fullTurn || toLon - fromLon === fullTurn;
    if (fromLat === toLat && (fromPole || sameLongitude)) {
      throw new TypeError(`Leg ${index + 1} needs two different geographic positions`);
    }
    const oppositeLongitude = fromLon - toLon === halfTurn || toLon - fromLon === halfTurn;
    if (fromLat === -toLat && (fromPole || oppositeLongitude)) {
      throw new TypeError(`Leg ${index + 1} connects antipodal stops, which have no unique shortest arc`);
    }
  }
  return { ...presentationText(value), nodes };
}
export function render(parameters, { measureText, options, label }) {
  const layout = layoutItineraryAtlas(parameters, measureText, options, label);
  return { body: React.createElement(ItineraryAtlasBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
