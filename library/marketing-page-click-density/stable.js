import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ClickDensityBody, layoutClickDensity, viewportGrid } from "./marketing-page-click-density.jsx";

export const id = "marketing-page-click-density";
const coordinate = (axis) => ({
  type: "number", minimum: 0, maximum: 100,
  description: `${axis} coordinate on the supplied 0–100 viewport scale. Preserve every supplied decimal digit. Region membership uses exact boundary comparisons, so a value immediately before a boundary differs from the boundary value.`,
});
const regionsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 21},
  x: coordinate("Horizontal"),
  y: coordinate("Vertical"),
  width: {"type": "number", "minimum": 1, "maximum": 100, "description": "Supplied horizontal extent. Preserve every decimal digit because x plus width defines the exact right boundary."},
  height: {"type": "number", "minimum": 1, "maximum": 100, "description": "Supplied vertical extent. Preserve every decimal digit because y plus height defines the exact bottom boundary."},
};
const pointsFields = {
  x: coordinate("Horizontal"),
  y: coordinate("Vertical"),
  count: {"type": "integer", "minimum": 1, "maximum": 1000000.0},
};
export const systemInstruction = `Show where observed clicks concentrate on a supplied layout and tally clicks inside and outside the known regions. Use for product pages, portals or form layouts. Supply 2 to 10 disjoint regions in a 3:2 viewport. Each region has a distinct label up to 21 characters, x and y measured from the upper left on a 0 to 100 scale, and width and height from 1 to 100 that fit the viewport. Supply 3 to 50 points with x and y on the same scale and a whole observed click count from 1 to 1000000. Copy each supplied x, y, width and height with its exact decimal digits. A point exactly on an interior shared edge belongs to the region that starts at that edge. A point even slightly before it is a different location. Covered outer viewport edges are included. Never invent regions, click positions or counts. ${presentationInstruction("that names the page and the click observations")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    regions: { type: "array", minItems: 2, maxItems: 10, items: { type: "object", additionalProperties: false, properties: regionsFields, required: Object.keys(regionsFields) } },
    points: { type: "array", minItems: 3, maxItems: 50, items: { type: "object", additionalProperties: false, properties: pointsFields, required: Object.keys(pointsFields) } },
  },
  required: ["regions", "points"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const regions = requireList(input.regions, "regions", { min: fields.regions.minItems, max: fields.regions.maxItems, noun: "regions" }).map((item, i) => {
    const field = `regions[${i}]`;
    requireKnownFields(item, field, regionsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: regionsFields.label.maxLength }),
      ...Object.fromEntries(["x", "y", "width", "height"].map((key) => [key,
        requiredNumber(item[key], field + "." + key, { min: regionsFields[key].minimum, max: regionsFields[key].maximum }),
      ])),
    };
  });
  requireDistinctText(regions.map(({ label }) => label), "region labels");
  const points = requireList(input.points, "points", { min: fields.points.minItems, max: fields.points.maxItems, noun: "click observations" }).map((item, i) => {
    const field = `points[${i}]`;
    requireKnownFields(item, field, pointsFields);
    return {
      x: requiredNumber(item.x, field + ".x", { min: pointsFields.x.minimum, max: pointsFields.x.maximum }),
      y: requiredNumber(item.y, field + ".y", { min: pointsFields.y.minimum, max: pointsFields.y.maximum }),
      count: requiredNumber(item.count, field + ".count", { min: pointsFields.count.minimum, max: pointsFields.count.maximum, integer: true }),
    };
  });

  const { edge, bounds } = viewportGrid(regions);
  for (const [index, region] of bounds.entries()) {
    if (region.right > edge || region.bottom > edge) throw new TypeError("Page regions must fit the supplied viewport");
    if (bounds.slice(0, index).some((other) =>
      region.left < other.right && other.left < region.right && region.top < other.bottom && other.top < region.bottom,
    )) throw new TypeError("Page regions cannot overlap");
  }
  return { ...presentationText(input), regions, points };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutClickDensity(parameters, measureText, options, localize);
  return { body: React.createElement(ClickDensityBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
