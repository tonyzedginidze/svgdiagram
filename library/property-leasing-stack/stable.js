import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requiredExactText,
  requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PropertyLeasingStackBody, floorAvailableArea, layoutPropertyLeasingStack } from "./property-leasing-stack.jsx";

export const id = "property-leasing-stack";
const floorsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 13},
  area: {"type": "number", "minimum": 1, "maximum": 500000.0, "description": "Original measured rentable area in square meters. Preserve every supplied decimal digit."},
};
const leasesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  floor: {"type": "string", "minLength": 1, "maxLength": 13},
  area: {"type": "number", "minimum": 0.01, "maximum": 500000.0, "description": "Original measured lease area in square meters. Preserve every supplied decimal digit."},
  expiryYear: {"type": "integer", "minimum": 1900, "maximum": 2200},
};
export const systemInstruction = `Show leased and vacant area in a schematic section of an office, showroom, or multi-floor property. Give two to eight floors in the supplied bottom-to-top order with distinct labels up to 13 characters and original rentable areas from 1 to 500,000 square meters. Give the complete current rent roll as zero to sixteen leases. Each lease has a distinct suite label up to 22 characters, an exact supplied floor label, original leased area from 0.01 to 500,000 square meters, and a whole expiryYear from 1900 to 2200. Preserve every supplied decimal digit of each measured rentable and leased area. Unallocated rentable area is vacant, so supply every known lease; no leases means a wholly vacant property. Width shows rentable area and depth is schematic. ${presentationInstruction("that names the property and scope of the rent roll")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    floors: { type: "array", minItems: 2, maxItems: 8, description: "Preserve the supplied bottom-to-top sequence of floors. When the source gives an ordered floor list, use that exact order.", items: { type: "object", additionalProperties: false, properties: floorsFields, required: Object.keys(floorsFields) } },
    leases: { type: "array", minItems: 0, maxItems: 16, items: { type: "object", additionalProperties: false, properties: leasesFields, required: Object.keys(leasesFields) } },
  },
  required: ["floors", "leases"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const floors = requireList(input.floors, "floors", { min: 2, max: 8, noun: "floors" }).map((item, i) => {
    const field = `floors[${i}]`;
    requireKnownFields(item, field, floorsFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: floorsFields.label.maxLength }),
      area: requiredNumber(item.area, field + ".area", { min: 1, max: 500000.0 }),
    };
  });
  requireDistinctText(floors.map(item => item.label), "floor labels");
  const leases = requireList(input.leases, "leases", { min: 0, max: 16, noun: "leases" }).map((item, i) => {
    const field = `leases[${i}]`;
    requireKnownFields(item, field, leasesFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
      floor: requiredExactText(item.floor, field + ".floor", { max: leasesFields.floor.maxLength }),
      area: requiredNumber(item.area, field + ".area", { min: 0.01, max: 500000.0 }),
      expiryYear: requiredNumber(item.expiryYear, field + ".expiryYear", { min: 1900, max: 2200, integer: true }),
    };
  });
  requireDistinctText(leases.map(item => item.label), "lease labels");

  const floorLabels = new Set(floors.map(({ label }) => label));
  if (leases.some(({ floor }) => !floorLabels.has(floor))) throw new TypeError("Every lease must name an exact supplied floor");
  for (const { label, area } of floors) {
    if (floorAvailableArea(area, leases.filter(({ floor }) => floor === label)) < 0) {
      throw new TypeError(label + " has more leased area than rentable area");
    }
  }
  return { ...presentationText(input), floors, leases };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPropertyLeasingStack(parameters, measureText, options, localize);
  return { body: React.createElement(PropertyLeasingStackBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
