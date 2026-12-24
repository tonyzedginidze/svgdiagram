import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { InvoiceVarianceAreaCutsBody, layoutInvoiceVarianceAreaCuts } from "./chart-invoice-variance-area-cuts.jsx";

export const id = "chart-invoice-variance-area-cuts";
export const systemInstruction = `Compare quoted and billed line amounts as quantity × unit-price rectangles on common axes. Use for supply orders, service hours, or shipping charges. Supply one common quantity unit up to 14 characters and a priceUnit up to 12 characters. Give 2 to 3 matched lineItems with distinct labels up to 21 characters. Each supplies quotedQuantity and billedQuantity as whole numbers from 0 to 100000 and quotedUnitPrice and billedUnitPrice from 0 to 1000000 in the common price unit. Preserve supplied zeros and give every quantity and unit price explicitly. At least one quoted or billed amount must be positive. Never invent line items or infer a cause for a difference. ${presentationInstruction("that names the invoice comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 14},
    priceUnit: {"type": "string", "minLength": 1, "maxLength": 12},
    lineItems: {
      "type": "array",
      "minItems": 2,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "quotedQuantity": {
            "type": "integer",
            "minimum": 0,
            "maximum": 100000
          },
          "quotedUnitPrice": {
            "type": "number",
            "description": "The supplied quoted unit price. Preserve all decimal digits without rounding.",
            "minimum": 0,
            "maximum": 1000000
          },
          "billedQuantity": {
            "type": "integer",
            "minimum": 0,
            "maximum": 100000
          },
          "billedUnitPrice": {
            "type": "number",
            "description": "The supplied billed unit price. Preserve all decimal digits without rounding.",
            "minimum": 0,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "quotedQuantity",
          "quotedUnitPrice",
          "billedQuantity",
          "billedUnitPrice"
        ]
      }
    },
  },
  required: ["unit","priceUnit","lineItems"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const priceUnit = requiredText(input.priceUnit, "priceUnit", { max: fields.priceUnit.maxLength });
  const schema = fields.lineItems.items.properties;
  const lineItems = requireList(input.lineItems, "lineItems", { min: fields.lineItems.minItems, max: fields.lineItems.maxItems, noun: "matched line items" }).map((entry, index) => {
    const field = "lineItems[" + index + "]";
    requireKnownFields(entry, field, schema);
    const label = requiredText(entry.label, field + ".label", { max: schema.label.maxLength });
    return {
      label,
      quotedQuantity: requiredNumber(entry.quotedQuantity, field + ".quotedQuantity", { min: schema.quotedQuantity.minimum, max: schema.quotedQuantity.maximum, integer: true }),
      quotedUnitPrice: requiredNumber(entry.quotedUnitPrice, field + ".quotedUnitPrice", { min: schema.quotedUnitPrice.minimum, max: schema.quotedUnitPrice.maximum }),
      billedQuantity: requiredNumber(entry.billedQuantity, field + ".billedQuantity", { min: schema.billedQuantity.minimum, max: schema.billedQuantity.maximum, integer: true }),
      billedUnitPrice: requiredNumber(entry.billedUnitPrice, field + ".billedUnitPrice", { min: schema.billedUnitPrice.minimum, max: schema.billedUnitPrice.maximum }),
    };
  });
  requireDistinctText(lineItems.map(({ label }) => label), "line item labels");
  if (!lineItems.some((item) => (item.quotedQuantity > 0 && item.quotedUnitPrice > 0) || (item.billedQuantity > 0 && item.billedUnitPrice > 0))) throw new TypeError("At least one quoted or billed amount must be positive");
  return { ...presentationText(input), unit, priceUnit, lineItems };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInvoiceVarianceAreaCuts(parameters, measureText, options, localize);
  return { body: React.createElement(InvoiceVarianceAreaCutsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
