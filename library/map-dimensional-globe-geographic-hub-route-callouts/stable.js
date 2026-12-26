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
import { PLACES } from "./geography.js";
import { GlobeBody, layoutGlobe } from "./map-dimensional-globe-geographic-hub-route-callouts.jsx";

export const id = "map-dimensional-globe-geographic-hub-route-callouts";
const placeIds = PLACES.map(place => place.id);
const reference = { type: "string", enum: placeIds };
const nodeProperties = { id: reference, description: { type: "string", minLength: 1, maxLength: 24 } };
const edgeProperties = { from: reference, to: reference };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: { type: "array", minItems: 2, maxItems: 5, items: {
      type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "description"],
    } },
    edges: { type: "array", minItems: 1, maxItems: 4, items: {
      type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to"],
    } },
  },
  required: ["nodes", "edges"],
};
export const systemInstruction = `Show one supplied business hub and its directed connections to one to four regional locations on a geographic globe. Suits office support, regional coordination and service coverage. Give two to five nodes, each with an exact supported Natural Earth place id and a description up to 24 characters identifying its supplied role. Give one to four edges, each with exact from and to ids: every edge leaves the same supplied hub, and every other node receives exactly one edge. Never infer a missing connection. Preserve source order. Supported place names, ids and exact coordinates come from the pinned Natural Earth v5.1.2 catalog: ${PLACES.map(place => `${place.name}: ${place.id}`).join("; ")}. Choose only these exact ids; arbitrary names, coordinates and places outside the fixed visible hemisphere are unsupported. The equatorial orthographic hemisphere remains centered at 40 degrees east, and exact positions never move to fit labels. Overlapping exact city markers and nearby locations whose complete labels cannot fit fail visibly. Arrows assert supplied connectivity only, never itineraries, transport paths, distances, flows, amounts or priority. Never invent connections, counts, dates, descriptions or geographic facts. Generalized public-domain Natural Earth 110m land is clipped to the true visible hemisphere. ${presentationInstruction("that identifies the business relationship and illustrative or reported status")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Connections", optional: true } };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const exactReference = (value, field) => {
    const id = requiredExactText(value, field, { min: 10, max: 10 });
    if (!placeIds.includes(id)) throw new TypeError(`${field} must exactly match a supported Natural Earth place ID`);
    return id;
  };
  const nodes = requireList(value.nodes, "nodes", { min: 2, max: 5 }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    return { id: exactReference(node.id, `${field}.id`), description: requiredText(node.description, `${field}.description`, { max: 24 }) };
  });
  requireDistinctIdentifiers(nodes.map(node => node.id), "Place identities");
  const edges = requireList(value.edges, "edges", { min: 1, max: 4 }).map((edge, index) => {
    const field = `edges[${index}]`;
    requireKnownFields(edge, field, edgeProperties);
    const from = exactReference(edge.from, `${field}.from`), to = exactReference(edge.to, `${field}.to`);
    if (from === to || !nodes.some(node => node.id === from) || !nodes.some(node => node.id === to)) throw new TypeError(`${field} must connect two distinct supplied locations`);
    return { from, to };
  });
  requireDistinctIdentifiers(edges.map(edge => edge.to), "Connection destinations");
  const hub = edges[0].from;
  if (edges.length !== nodes.length - 1 || edges.some(edge => edge.from !== hub) || nodes.some(node => node.id !== hub && !edges.some(edge => edge.to === node.id))) throw new TypeError("Every supplied regional location needs exactly one directed connection from the same supplied hub");
  return { ...presentationText(value), nodes, edges };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGlobe(parameters, measureText, options, localize);
  return { body: React.createElement(GlobeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
