import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { layoutWarehousePickPath, WarehousePickPathBody } from "./warehouse-order-pick-path.jsx";

export const id = "warehouse-order-pick-path";
const LIMITS = { aisles: 8, bays: 12, stops: 10, label: 22, minSpacing: 0.1, maxSpacing: 20 };
const stopsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.label},
  aisle: {"type": "integer", "minimum": 1, "maximum": LIMITS.aisles},
  bay: {"type": "integer", "minimum": 1, "maximum": LIMITS.bays},
};
export const systemInstruction = `Draw one order’s walk from dispatch through parallel storage aisles and back. It suits a supplied front-cross-aisle layout and a known picking sequence. Give 1–${LIMITS.aisles} aisles, 1–${LIMITS.bays} bays per aisle, and aisleSpacing and baySpacing in meters (${LIMITS.minSpacing}–${LIMITS.maxSpacing}). Supply 1–${LIMITS.stops} stops in actual pick order with a label up to ${LIMITS.label} characters and one-based aisle and bay positions inside the grid. Preserve repeat visits and multiple picks at one position. Dispatch is one aisle spacing to the left of aisle 1 at the front. Travel between aisles goes via the front cross aisle, and travel within one aisle goes directly between bays. The walk ends at dispatch. Distances are derived from those rules; do not add route optimization, stops, dimensions or an alternate cross aisle. ${presentationInstruction("that names the pick route")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    aisles: {"type": "integer", "minimum": 1, "maximum": LIMITS.aisles},
    bays: {"type": "integer", "minimum": 1, "maximum": LIMITS.bays},
    aisleSpacing: {"type": "number", "minimum": LIMITS.minSpacing, "maximum": LIMITS.maxSpacing},
    baySpacing: {"type": "number", "minimum": LIMITS.minSpacing, "maximum": LIMITS.maxSpacing},
    stops: { type: "array", minItems: 1, maxItems: LIMITS.stops, items: { type: "object", additionalProperties: false, properties: stopsFields, required: Object.keys(stopsFields) } },
  },
  required: ["aisles", "bays", "aisleSpacing", "baySpacing", "stops"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const aisles = requiredNumber(input.aisles, "aisles", { min: 1, max: LIMITS.aisles, integer: true });
  const bays = requiredNumber(input.bays, "bays", { min: 1, max: LIMITS.bays, integer: true });
  const aisleSpacing = requiredNumber(input.aisleSpacing, "aisleSpacing", { min: LIMITS.minSpacing, max: LIMITS.maxSpacing });
  const baySpacing = requiredNumber(input.baySpacing, "baySpacing", { min: LIMITS.minSpacing, max: LIMITS.maxSpacing });
  const stops = requireList(input.stops, "stops", { min: 1, max: LIMITS.stops, noun: "stops" }).map((item, i) => {
    const field = `stops[${i}]`;
    requireKnownFields(item, field, stopsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: LIMITS.label }),
      aisle: requiredNumber(item.aisle, field + ".aisle", { min: 1, max: aisles, integer: true }),
      bay: requiredNumber(item.bay, field + ".bay", { min: 1, max: bays, integer: true }),
    };
  });
  return { ...presentationText(input), aisles, bays, aisleSpacing, baySpacing, stops };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWarehousePickPath(parameters, measureText, options, localize);
  return { body: React.createElement(WarehousePickPathBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
