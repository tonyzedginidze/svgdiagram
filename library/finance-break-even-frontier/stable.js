import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText, sumAmountProducts,
} from "svgdiagram-ai/kit";
import { BreakEvenFrontierBody, layoutBreakEvenFrontier } from "./finance-break-even-frontier.jsx";

export const id = "finance-break-even-frontier";

export const systemInstruction = `Show the sales and total cost crossing for a product, subscription, or ticketed event under constant pricing and variable cost. Give one monetary unit up to 10 characters, whole fixedCost from 1 to 100,000,000, whole variableCost per unit from 0 to 1,000,000, price per unit from 0.01 to 1,000,000, and maximum quantity from 1 to 1,000,000 whole units. Price exceeds variable cost and the modeled range has sales volumes on both sides of break-even. Use only supplied costs, price, and quantity. ${presentationInstruction("that names the sale and its break-even model")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    fixedCost: {"type": "integer", "minimum": 1, "maximum": 100000000},
    variableCost: {"type": "integer", "minimum": 0, "maximum": 1000000},
    price: {"type": "number", "minimum": 0.01, "maximum": 1000000},
    quantity: {"type": "integer", "minimum": 1, "maximum": 1000000},
  },
  required: ["unit", "fixedCost", "variableCost", "price", "quantity"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const read = (key) => requiredNumber(input[key], key, { min: fields[key].minimum, max: fields[key].maximum, integer: fields[key].type === "integer" });
  const fixedCost = read("fixedCost"), variableCost = read("variableCost"), price = read("price"), quantity = read("quantity");
  if (price <= variableCost || sumAmountProducts([[price, quantity], [-variableCost, quantity], [-fixedCost, 1]]) <= 0) {
    throw new TypeError("The modeled sales range must extend beyond break-even");
  }
  return { ...presentationText(input), unit, fixedCost, variableCost, price, quantity };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBreakEvenFrontier(parameters, measureText, options, localize);
  return { body: React.createElement(BreakEvenFrontierBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
