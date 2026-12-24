import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SheetLiveAreaBody, layoutSheetLiveArea } from "./plan-sheet-live-area.jsx";

export const id = "plan-sheet-live-area";

export const systemInstruction = `Show the artwork, trim, and text-safe boundaries of one label, print sheet, or piece of signage at the same scale. Give one linear unit up to 12 characters and the final trim width and height from 1 to 10,000. Give bleed, the uniform extension beyond every trim edge, and inset, the uniform distance inside every trim edge, each from 0 to 1,000. The text-safe area must retain positive width and height. A zero bleed or inset shares the trim boundary. Use only supplied dimensions. ${presentationInstruction("that names the artwork or sheet")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    width: {"type": "number", "minimum": 1, "maximum": 10000},
    height: {"type": "number", "minimum": 1, "maximum": 10000},
    bleed: {"type": "number", "minimum": 0, "maximum": 1000},
    inset: {"type": "number", "minimum": 0, "maximum": 1000},
  },
  required: ["unit", "width", "height", "bleed", "inset"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  const fields = responseSchema.properties;
  requireKnownFields(value, "parameters", fields);
  const unit = requiredText(value.unit, "unit", { max: fields.unit.maxLength });
  const number = (field) => requiredNumber(value[field], field, { min: fields[field].minimum, max: fields[field].maximum });
  const width = number("width");
  const height = number("height");
  const bleed = number("bleed");
  const inset = number("inset");
  if (inset * 2 >= Math.min(width, height)) throw new TypeError("inset: the safe area must have positive width and height");
  return { ...presentationText(value), unit, width, height, bleed, inset };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSheetLiveArea(parameters, measureText, options, localize);
  return { body: React.createElement(SheetLiveAreaBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
