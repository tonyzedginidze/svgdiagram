import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CasePackOverhangBody, layoutCasePackOverhang } from "./procurement-case-pack-overhang.jsx";

export const id = "procurement-case-pack-overhang";
export const systemInstruction = `Show 2 to 4 distinct purchase items with labels up to 21 characters. Give each item its whole quantity of units needed, from 1 to 5000, and the case capacity as packRows from 2 to 3 multiplied by packColumns from 2 to 5. Cases may only be purchased whole. Draw the last purchased carton, including its needed and surplus slots. Keep item order and never invent quantities, pack arrangements or ordering policy. ${presentationInstruction("that names the purchase or stock order")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    products: {
      "type": "array",
      "minItems": 2,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "quantity": {
            "type": "integer",
            "minimum": 1,
            "maximum": 5000
          },
          "packRows": {
            "type": "integer",
            "minimum": 2,
            "maximum": 3
          },
          "packColumns": {
            "type": "integer",
            "minimum": 2,
            "maximum": 5
          }
        },
        "required": [
          "label",
          "quantity",
          "packRows",
          "packColumns"
        ]
      }
    },
  },
  required: ["products"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const schema = fields.products.items.properties;
  const products = requireList(input.products, "products", { min: fields.products.minItems, max: fields.products.maxItems }).map((entry, index) => {
    const field = "products[" + index + "]";
    requireKnownFields(entry, field, schema);
    const numbers = Object.fromEntries(["quantity", "packRows", "packColumns"].map((name) => [
      name, requiredNumber(entry[name], field + "." + name, { min: schema[name].minimum, max: schema[name].maximum, integer: true }),
    ]));
    return { label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }), ...numbers };
  });
  requireDistinctText(products.map(({ label }) => label), "purchase item labels");
  return { ...presentationText(input), products };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCasePackOverhang(parameters, measureText, options, localize);
  return { body: React.createElement(CasePackOverhangBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
