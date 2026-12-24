import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, calendarDay, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FifoCutawayBody, layoutFifoCutaway } from "./inventory-fifo-lot-cutaway.jsx";

export const id = "inventory-fifo-lot-cutaway";
const receiptLedger = "Include every supplied receipt lot in chronological order, including lots the withdrawal leaves untouched. Keep the supplied receipt order when dates match.";
const receiptQuantityDescription = "The exact original quantity received for this lot before the withdrawal.";
export const systemInstruction = `Show a first-in-first-out withdrawal of stock, components, or supplies from supplied receipt lots. Give one common unit up to 12 characters, issuedCount as a whole number from zero through the sum of all receipts, and three to six receipt lots. ${receiptLedger} Each lot has a distinct label up to 16 characters, a real receipt date in YYYY-MM-DD, and a whole receiptQuantity from 1 to 1,000,000. ${receiptQuantityDescription} The renderer calculates remaining quantities. Use supplied dates and quantities only. ${presentationInstruction("that names the stocked item")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    issuedCount: {"type": "integer", "minimum": 0, "maximum": 6000000},
    lots: {
      "type": "array",
      "description": receiptLedger,
      "minItems": 3,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
          },
          "date": {
            "type": "string",
            "pattern": "^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$"
          },
          "receiptQuantity": {
            "type": "integer",
            "description": receiptQuantityDescription,
            "minimum": 1,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "date",
          "receiptQuantity"
        ]
      }
    },
  },
  required: ["unit","issuedCount","lots"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.lots.items.properties;
  const lots = requireList(input.lots, "lots", { min: fields.lots.minItems, max: fields.lots.maxItems, noun: "receipt lots" }).map((entry, i) => {
    const field = "lots[" + i + "]";
    requireKnownFields(entry, field, schema);
    calendarDay(entry.date, field + ".date");
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      date: entry.date,
      receiptQuantity: requiredNumber(entry.receiptQuantity, field + ".receiptQuantity", { min: schema.receiptQuantity.minimum, max: schema.receiptQuantity.maximum, integer: true }),
    };
  });
  requireDistinctText(lots.map(({ label }) => label), "lot labels");
  if (lots.some((lot, index) => index && lot.date < lots[index - 1].date)) throw new TypeError("Lots must be in chronological receipt order");
  const total = lots.reduce((sum, { receiptQuantity }) => sum + receiptQuantity, 0);
  const issuedCount = requiredNumber(input.issuedCount, "issuedCount", { min: fields.issuedCount.minimum, max: total, integer: true });
  return { ...presentationText(input), unit, issuedCount, lots };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFifoCutaway(parameters, measureText, options, localize);
  return { body: React.createElement(FifoCutawayBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
