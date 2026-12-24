import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./procurement-supplier-concentration.jsx";

export const id = "procurement-supplier-concentration";
const rowsFields = {
  category: {"type": "string", "minLength": 1, "maxLength": 20},
  supplier: {"type": "string", "minLength": 1, "maxLength": 22},
  value: {"type": "number", "minimum": 0.001, "maximum": 1000000000.0},
};
export const systemInstruction = `Nest supplier spending inside category territories. The footprint of each cell approximates its fraction of total spend, while consolidated supplier shares expose dependence across categories. Supply one positive spend amount per category and supplier pair in one currency basis. Reuse the exact supplier name across categories to consolidate it. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    rows: { type: "array", minItems: 4, maxItems: 18, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const rows = requireList(input.rows, "rows", { min: 4, max: 18, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      category: requiredExactText(item.category, field + ".category", { max: 20 }),
      supplier: requiredExactText(item.supplier, field + ".supplier", { max: 22 }),
      value: requiredNumber(item.value, field + ".value", { min: 0.001, max: 1000000000.0 }),
    };
  });

  const groups=new Set(rows.map(r=>r.category));
  if(groups.size<2||groups.size>6||new Set(rows.map(r=>JSON.stringify([r.category,r.supplier]))).size!==rows.length) throw new TypeError("provide two to six categories and unique category/supplier amounts");
  return { ...presentationText(input), unit, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
