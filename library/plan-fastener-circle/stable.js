import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { FastenerCircleBody, layoutFastenerCircle } from "./plan-fastener-circle.jsx";

export const id = "plan-fastener-circle";

export const systemInstruction = `Show the front view of an equally spaced pattern on a circular plate, flange, or mounting ring. Give one linear unit up to 12 characters. Give radius for the plate, pitchRadius for the circle through the hole centers, and holeRadius, all from 1 to 10,000. Give the whole hole count from 3 to 12 and the starting rotation in degrees from 0 inclusive to 360 exclusive, clockwise from the top. Every hole must clear the plate edge and its neighbors. Use only supplied dimensions, count, and rotation. ${presentationInstruction("that names the mounting plate and its pattern")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    radius: {"type": "number", "minimum": 1, "maximum": 10000},
    pitchRadius: {"type": "number", "minimum": 1, "maximum": 10000},
    holeRadius: {"type": "number", "minimum": 1, "maximum": 10000},
    count: {"type": "integer", "minimum": 3, "maximum": 12},
    rotation: {"type": "number", "minimum": 0, "exclusiveMaximum": 360},
  },
  required: ["unit", "radius", "pitchRadius", "holeRadius", "count", "rotation"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  const fields = responseSchema.properties;
  requireKnownFields(value, "parameters", fields);
  const unit = requiredText(value.unit, "unit", { max: fields.unit.maxLength });
  const number = (field) => requiredNumber(value[field], field, {
    min: fields[field].minimum,
    max: fields[field].maximum,
    integer: fields[field].type === "integer",
  });
  const radius = number("radius");
  const pitchRadius = number("pitchRadius");
  const holeRadius = number("holeRadius");
  const count = number("count");
  const rotation = number("rotation");
  if (rotation >= fields.rotation.exclusiveMaximum) throw new TypeError("rotation must be less than 360°");
  if (sumAmounts([radius, -pitchRadius, -holeRadius]) <= 0 || holeRadius >= pitchRadius * Math.sin(Math.PI / count)) {
    throw new TypeError("Every hole must clear the plate edge and its nearest neighbors");
  }
  return { ...presentationText(value), unit, radius, pitchRadius, holeRadius, count, rotation };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFastenerCircle(parameters, measureText, options, localize);
  return { body: React.createElement(FastenerCircleBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
