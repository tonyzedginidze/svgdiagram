import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { UniformPriceBookBody, layoutUniformPriceBook } from "./finance-uniform-price-book.jsx";

export const id = "finance-uniform-price-book";
const bidsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 20},
  price: {"type": "number", "minimum": 0.001, "maximum": 10000000.0},
  quantity: {"type": "integer", "minimum": 1, "maximum": 100000000.0},
};
export const systemInstruction = `Show a uniform-price sale of securities, inventory, or allocation units on a cumulative bid staircase. Give one monetary unit up to 10 characters and offered quantity from 1 to 100,000,000 whole units. Give three to ten bids with distinct labels up to 20 characters, distinct limit prices from 0.001 to 10,000,000, and whole quantities from 1 to 100,000,000. Total demand exceeds supply. A supplied aggregate price level is one bid. Highest-priced bids fill first and all winners pay the last accepted price. Use the supplied bid amounts and prices only, with no invented allocation at a shared price. ${presentationInstruction("that names the auction or placement")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    quantity: {"type": "integer", "minimum": 1, "maximum": 100000000.0},
    bids: { type: "array", minItems: 3, maxItems: 10, items: { type: "object", additionalProperties: false, properties: bidsFields, required: Object.keys(bidsFields) } },
  },
  required: ["unit", "quantity", "bids"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const quantity = requiredNumber(input.quantity, "quantity", { min: 1, max: 100000000.0, integer: true });
  const bids = requireList(input.bids, "bids", { min: 3, max: 10, noun: "bids" }).map((item, i) => {
    const field = `bids[${i}]`;
    requireKnownFields(item, field, bidsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 20 }),
      price: requiredNumber(item.price, field + ".price", { min: 0.001, max: 10000000.0 }),
      quantity: requiredNumber(item.quantity, field + ".quantity", { min: 1, max: 100000000.0, integer: true }),
    };
  });
  requireDistinctText(bids.map(item => item.label), "bid labels");

  if (new Set(bids.map(({ price }) => price)).size !== bids.length) throw new TypeError("Bid price levels must be distinct");
  if (bids.reduce((sum, bid) => sum + bid.quantity, 0) <= quantity) throw new TypeError("Offered supply must be oversubscribed");
  return { ...presentationText(input), unit, quantity, bids };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutUniformPriceBook(parameters, measureText, options, localize);
  return { body: React.createElement(UniformPriceBookBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
