import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HorizontalTankFillBody, layoutHorizontalTankFill } from "./plan-horizontal-tank-fill.jsx";

export const id = "plan-horizontal-tank-fill";
export const systemInstruction = `Compare two measured liquid levels in the same level, horizontal, flat-ended cylinder, such as a water, beverage, or process tank. Give the common linear unit up to eight characters, then the internal radius and length, each from 0.1 to 10,000. Give before and after as the liquid heights above the lowest inside point, each from zero through twice the radius. Use only supplied dimensions and heights. The drawing assumes a level, steady surface and no occupied internal volume and derives volume in cubic units from the circular segment area and length. Include hypothetical or illustrative wording only for made-up examples. ${presentationInstruction("that names the tank and its two observed liquid levels")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 8},
    radius: {"type": "number", "minimum": 0.1, "maximum": 10000},
    length: {"type": "number", "minimum": 0.1, "maximum": 10000},
    before: {"type": "number", "minimum": 0, "maximum": 20000},
    after: {"type": "number", "minimum": 0, "maximum": 20000},
  },
  required: ["unit","radius","length","before","after"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const numeric=(field)=>requiredNumber(input[field],field,{min:fields[field].minimum,max:fields[field].maximum});
  const unit=requiredText(input.unit,"unit",{max:fields.unit.maxLength});
  const radius=numeric("radius"),length=numeric("length"),before=numeric("before"),after=numeric("after");
  if (Math.max(before, after) > radius * 2) throw new TypeError("Each height must be at most the internal diameter");
  return {...presentationText(input),unit,radius,length,before,after};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHorizontalTankFill(parameters, measureText, options, localize);
  return { body: React.createElement(HorizontalTankFillBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
