import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { WoundRollStockBody, layoutWoundRollStock } from "./plan-wound-roll-stock.jsx";

export const id = "plan-wound-roll-stock";
export const systemInstruction = `Compare how much paper, label stock, film, or fabric remains on the same roll at two measured radii. Give the common linear unit up to 10 characters. Give coreRadius, measured to the outside of the empty core, from 0.1 to 5,000, uniform material thickness from 0.0001 to 100, and before and after outer radii from 0.1 to 5,000. The before radius exceeds after, and after is at least the core radius. Use only supplied measurements. A tightly wound ideal model estimates stock length as annular area divided by thickness, with no assumed gaps, compression, or tail loss. Front radii share a scale and depth is schematic. ${presentationInstruction("that names the roll stock and the measured comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    coreRadius: {"type": "number", "minimum": 0.1, "maximum": 5000},
    thickness: {"type": "number", "minimum": 0.0001, "maximum": 100},
    before: {"type": "number", "minimum": 0.1, "maximum": 5000},
    after: {"type": "number", "minimum": 0.1, "maximum": 5000},
  },
  required: ["unit","coreRadius","thickness","before","after"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const numeric=(field)=>requiredNumber(input[field],field,{min:fields[field].minimum,max:fields[field].maximum});
  const unit=requiredText(input.unit,"unit",{max:fields.unit.maxLength});
  const coreRadius=numeric("coreRadius"),thickness=numeric("thickness");
  const before=numeric("before"),after=numeric("after");
  if (before <= after || after < coreRadius) throw new TypeError("before must exceed after, and after cannot be below the core radius");
  return {...presentationText(input),unit,coreRadius,thickness,before,after};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWoundRollStock(parameters, measureText, options, localize);
  return { body: React.createElement(WoundRollStockBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
