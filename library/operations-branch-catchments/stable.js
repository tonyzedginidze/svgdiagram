import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BranchCatchmentsBody, layoutBranchCatchments } from "./operations-branch-catchments.jsx";
import { assignBranchIndexes } from "./branch-assignments.js";

export const id = "operations-branch-catchments";
const coordinateField = {
  type: "number",
  minimum: 0,
  maximum: 1000,
  description: "The supplied coordinate in kilometers. Keep every decimal digit, including digits that separate points near a catchment boundary.",
};
const nodesFields = {
  id: {"type": "string", "minLength": 1, "maxLength": 10},
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  x: coordinateField,
  y: coordinateField,
};
const locationsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  x: coordinateField,
  y: coordinateField,
  count: {"type": "integer", "minimum": 0, "maximum": 10000},
};
export const systemInstruction = `Show the exact nearest-branch partition of a square district. It suits service planning, branch catchments and pickup locations on a common planar scale. Supply width from 1 to 1,000 kilometers. Give three to six branch nodes with exact id of up to 10 characters, distinct label up to 22 characters and distinct x and y positions in kilometers. Give up to 40 service locations with distinct labels up to 22 characters, distinct x and y, and supplied whole weekly stop count from 0 to 10,000. Coordinates are measured rightward and upward from the lower-left corner. Copy the supplied width and every coordinate in kilometers at the given precision. All points are inside the district, every location has one unique nearest branch by straight-line distance, and zeros mean explicitly no weekly stops. Do not invent planned service, travel routes, demand, accessibility or branch identities. ${presentationInstruction("that names the district and branches")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    width: { type: "number", minimum: 1, maximum: 1000, description: "The exact supplied district width in kilometers. A value of 1 means 1 kilometer." },
    nodes: { type: "array", minItems: 3, maxItems: 6, items: { type: "object", additionalProperties: false, properties: nodesFields, required: Object.keys(nodesFields) } },
    locations: { type: "array", minItems: 0, maxItems: 40, items: { type: "object", additionalProperties: false, properties: locationsFields, required: Object.keys(locationsFields) } },
  },
  required: ["width", "nodes", "locations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const width = requiredNumber(input.width, "width", { min: 1, max: 1000 });
  const nodes = requireList(input.nodes, "nodes", { min: 3, max: 6, noun: "nodes" }).map((item, i) => {
    const field = `nodes[${i}]`;
    requireKnownFields(item, field, nodesFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: 10 }),
      label: requiredText(item.label, field + ".label", { max: 22 }),
      x: requiredNumber(item.x, field + ".x", { min: 0, max: 1000 }),
      y: requiredNumber(item.y, field + ".y", { min: 0, max: 1000 }),
    };
  });
  requireDistinctText(nodes.map(item => item.label), "nodes labels");
  const locations = requireList(input.locations, "locations", { min: 0, max: 40, noun: "locations" }).map((item, i) => {
    const field = `locations[${i}]`;
    requireKnownFields(item, field, locationsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
      x: requiredNumber(item.x, field + ".x", { min: 0, max: 1000 }),
      y: requiredNumber(item.y, field + ".y", { min: 0, max: 1000 }),
      count: requiredNumber(item.count, field + ".count", { min: 0, max: 10000, integer: true }),
    };
  });
  requireDistinctText(locations.map(item => item.label), "locations labels");

  if (new Set(nodes.map(({ id }) => id)).size !== nodes.length) throw new TypeError("Branch IDs must be unique exact values");
  const positions = (points) => new Set(points.map(({ x, y }) => JSON.stringify([x, y])));
  if (positions(nodes).size !== nodes.length) throw new TypeError("Branches must occupy distinct coordinates");
  if (positions(locations).size !== locations.length) throw new TypeError("Service locations must occupy distinct coordinates");
  if ([...locations, ...nodes].some(({ x, y }) => x > width || y > width)) throw new TypeError("All points must be inside the square service district");
  assignBranchIndexes(nodes, locations);
  return { ...presentationText(input), width, nodes, locations };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBranchCatchments(parameters, measureText, options, localize);
  return { body: React.createElement(BranchCatchmentsBody, { layout, localize }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
