import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { VenuePlanBody, layoutVenuePlan } from "./plan-isometric-cutaway-rooms-shared-wall-door-openings.jsx";

export const id = "plan-isometric-cutaway-rooms-shared-wall-door-openings";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const coordinate = { type: "number", minimum: 0, maximum: 24 };
const extent = { type: "number", minimum: 2, maximum: 24 };
const boundaryProperties = { id: text(24), width: extent, height: extent };
const groupProperties = { id: text(24), label: text(18), x: coordinate, y: coordinate, width: extent, height: extent };
const edgeProperties = {
  id: text(24),
  kind: { type: "string", enum: ["entrance", "opening"] },
  label: text(18),
  from: text(24),
  to: text(24),
  endpoints: {
    type: "array", minItems: 4, maxItems: 4, items: coordinate,
  },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    boundary: { type: "object", additionalProperties: false, properties: boundaryProperties, required: ["id", "width", "height"] },
    groups: {
      type: "array", minItems: 3, maxItems: 3,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: Object.keys(groupProperties) },
    },
    edges: {
      type: "array", minItems: 3, maxItems: 3,
      items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["id", "kind", "from", "to", "endpoints"] },
    },
  },
  required: ["boundary", "groups", "edges"],
};

export const systemInstruction = `Draw a simple three-space venue wayfinding plan from supplied spatial facts. Do not invent physical layout from room labels. boundary supplies one unique id and its width and height in a common planar coordinate system: x increases right and y toward the front. groups contains exactly three identified labeled rectangles, in order: one full-depth left space, the upper-right space, then the lower-right space. Their supplied x/y/width/height must exactly tile the boundary without overlaps or holes. Coordinates are finite 0–24 and extents 2–24, with no inferred unit or dimension ledger. Exactly three edges preserve exact identifiers and endpoints, each a flat four-number array [x1,y1,x2,y2]. One entrance runs left-to-right along the boundary's front edge, from boundary.id to the left space id; its required label names the entrance in the request's language. The other two edges are openings in the shared vertical partition, one for each right space; from/to reference the two exact adjoining space ids without implying travel direction. Their endpoints run back-to-front. Internal openings have no label field. Every opening stays at least 0.4 coordinate units from corners and junctions and spans at least 0.8 units. Preserve complete supplied room labels (up to 18 characters), extents and opening positions; never snap, rotate, resize, infer occupancy, add furniture or claim construction compliance. Uniform low wall height and thickness are schematic cutaway material, not measured dimensions. ${presentationInstruction("that identifies the venue or event")}`;

function distinctIds(records, field) {
  if (new Set(records.map(({ id }) => id)).size !== records.length) throw new TypeError(`${field} must retain distinct exact ids`);
}

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.boundary, "boundary", boundaryProperties);
  const boundary = {
    id: requiredExactText(value.boundary.id, "boundary.id", { max: 24 }),
    width: requiredNumber(value.boundary.width, "boundary.width", { min: 2, max: 24 }),
    height: requiredNumber(value.boundary.height, "boundary.height", { min: 2, max: 24 }),
  };
  const groups = requireList(value.groups, "groups", { min: 3, max: 3, noun: "adjoining spaces" }).map((group, index) => {
    const field = `groups[${index}]`;
    requireKnownFields(group, field, groupProperties);
    return {
      id: requiredExactText(group.id, `${field}.id`, { max: 24 }),
      label: requiredText(group.label, `${field}.label`, { max: 18 }),
      x: requiredNumber(group.x, `${field}.x`, { min: 0, max: 24 }),
      y: requiredNumber(group.y, `${field}.y`, { min: 0, max: 24 }),
      width: requiredNumber(group.width, `${field}.width`, { min: 2, max: 24 }),
      height: requiredNumber(group.height, `${field}.height`, { min: 2, max: 24 }),
    };
  });
  distinctIds([{ id: boundary.id }, ...groups], "boundary and spaces");
  requireDistinctText(groups.map(({ label }) => label), "Space labels");
  const [left, upper, lower] = groups;
  const tilesBoundary = left.x === 0 && left.y === 0 && left.height === boundary.height
    && upper.x === left.width && upper.y === 0 && lower.x === left.width
    && upper.width === lower.width && lower.y === upper.height
    && equalAmountSums([left.width, upper.width], [boundary.width])
    && equalAmountSums([upper.height, lower.height], [boundary.height]);
  if (!tilesBoundary) throw new TypeError("Supplied rectangles must exactly tile the footprint as one full-depth left space and two stacked right spaces");

  const edges = requireList(value.edges, "edges", { min: 3, max: 3, noun: "physical openings" }).map((edge, index) => {
    const field = `edges[${index}]`;
    requireKnownFields(edge, field, edgeProperties);
    const kind = requireChoice(edge.kind, `${field}.kind`, ["entrance", "opening"]);
    if (kind === "opening" && Object.hasOwn(edge, "label")) throw new TypeError(`${field}.label is unsupported for an internal opening`);
    return {
      id: requiredExactText(edge.id, `${field}.id`, { max: 24 }),
      kind,
      ...(kind === "entrance" && { label: requiredText(edge.label, `${field}.label`, { max: 18 }) }),
      from: requiredExactText(edge.from, `${field}.from`, { max: 24 }),
      to: requiredExactText(edge.to, `${field}.to`, { max: 24 }),
      endpoints: requireList(edge.endpoints, `${field}.endpoints`, {
        min: 4, max: 4, noun: "endpoint coordinates [x1,y1,x2,y2]",
      }).map((coordinate, pointIndex) => requiredNumber(coordinate, `${field}.endpoints[${pointIndex}]`, { min: 0, max: 24 })),
    };
  });
  distinctIds(edges, "Openings");
  const entrances = edges.filter(({ kind }) => kind === "entrance");
  if (entrances.length !== 1) throw new TypeError("Exactly one supplied entrance must own the outer opening");
  const entrance = entrances[0];
  const [startX, startY, endX, endY] = entrance.endpoints;
  if (entrance.from !== boundary.id || entrance.to !== left.id || startY !== boundary.height || endY !== boundary.height
    || startX < 0.4 || endX > sumAmounts([left.width, -0.4]) || sumAmounts([endX, -startX]) < 0.8) {
    throw new TypeError("Entrance must belong to the left space and retain a forward front-edge span of at least 0.8 with 0.4 corner clearance");
  }
  const reached = new Set();
  for (const opening of edges.filter(({ kind }) => kind === "opening")) {
    const other = [upper, lower].find(({ id }) => (opening.from === left.id && opening.to === id) || (opening.to === left.id && opening.from === id));
    if (!other || reached.has(other.id)) throw new TypeError("Each right space needs its own exact shared opening to the left space");
    reached.add(other.id);
    const [x1, y1, x2, y2] = opening.endpoints;
    if (x1 !== left.width || x2 !== left.width || y1 < sumAmounts([other.y, 0.4])
      || y2 > sumAmounts([other.y, other.height, -0.4]) || sumAmounts([y2, -y1]) < 0.8) {
      throw new TypeError("Opening endpoints must retain an increasing shared-partition span of at least 0.8 with 0.4 corner and junction clearance");
    }
  }
  return { ...presentationText(value), boundary, groups, edges };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutVenuePlan(parameters, measureText, options);
  return {
    body: React.createElement(VenuePlanBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
