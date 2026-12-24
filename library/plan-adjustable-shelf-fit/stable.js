import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { AdjustableShelfFitBody, layoutAdjustableShelfFit } from "./plan-adjustable-shelf-fit.jsx";

export const id = "plan-adjustable-shelf-fit";
export const systemInstruction = `Compare vertical fit around one adjustable shelf in a cupboard, storage rack, or display case. Give the common unit up to nine characters, the clear inside height from 1 to 1,000, and shelf thickness from 1 to 80. Give before and after, the two underside elevations from the inside floor, each from 1 to 1,000. Both shelf positions must leave a positive opening above and below. Give exactly two products bottom to top, each with a distinct name up to 22 characters and a full height from 1 to 1,000. The same products stay on their supplied levels in both views. Use only supplied measurements. The drawing shows vertical clearance, including exact contact and interference, without inferring width, depth, or working clearance. ${presentationInstruction("that names the cabinet and the shelf adjustment")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 9},
    height: {"type": "number", "minimum": 1, "maximum": 1000},
    thickness: {"type": "number", "minimum": 1, "maximum": 80},
    before: {"type": "number", "minimum": 1, "maximum": 1000},
    after: {"type": "number", "minimum": 1, "maximum": 1000},
    products: {
      "type": "array",
      "minItems": 2,
      "maxItems": 2,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 22
          },
          "height": {
            "type": "number",
            "minimum": 1,
            "maximum": 1000
          }
        },
        "required": [
          "name",
          "height"
        ]
      }
    },
  },
  required: ["unit","height","thickness","before","after","products"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const numeric = (value, key, schema = fields[key]) => requiredNumber(value, key, {min: schema.minimum, max: schema.maximum});
  const unit = requiredText(input.unit, "unit", {max: fields.unit.maxLength});
  const height = numeric(input.height, "height");
  const thickness = numeric(input.thickness, "thickness");
  const before = numeric(input.before, "before");
  const after = numeric(input.after, "after");
  if (sumAmounts([height, -before, -thickness]) <= 0 || sumAmounts([height, -after, -thickness]) <= 0) throw new TypeError("Both shelf positions must leave a positive opening above the shelf");
  const schema = fields.products.items.properties;
  const products = requireList(input.products, "products", {min: fields.products.minItems, max: fields.products.maxItems, noun: "products"}).map((product, index) => {
    const field = "products[" + index + "]";
    requireKnownFields(product, field, schema);
    return {name: requiredText(product.name, field + ".name", {max: schema.name.maxLength}), height: numeric(product.height, field + ".height", schema.height)};
  });
  requireDistinctText(products.map(({name}) => name), "product names");
  return {...presentationText(input), unit, height, thickness, before, after, products};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAdjustableShelfFit(parameters, measureText, options, localize);
  return { body: React.createElement(AdjustableShelfFitBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
