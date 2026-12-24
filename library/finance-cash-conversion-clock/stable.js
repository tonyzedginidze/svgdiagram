import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber,
} from "svgdiagram-ai/kit";
import { CashConversionClockBody, layoutCashConversionClock } from "./finance-cash-conversion-clock.jsx";

export const id = "finance-cash-conversion-clock";

export const systemInstruction = `Show the cash conversion cycle for retail, manufacturing, or distribution on one day scale. Supply inventoryDays, receivableDays and payableDays as the average durations for a common reporting period, each from 0 to 3,000 days and at least one positive. The clock begins at purchase. Sale follows the inventory duration, collection adds the receivable duration, and supplier payment follows the payable duration from purchase. A negative cash cycle means collection precedes payment, and zero means they occur on the same modeled day. Use the supplied durations only. ${presentationInstruction("that names the business and its cash cycle")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inventoryDays: {"type": "number", "minimum": 0, "maximum": 3000},
    receivableDays: {"type": "number", "minimum": 0, "maximum": 3000},
    payableDays: {"type": "number", "minimum": 0, "maximum": 3000},
  },
  required: ["inventoryDays", "receivableDays", "payableDays"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const inventoryDays = requiredNumber(input.inventoryDays, "inventoryDays", { min: 0, max: 3000 });
  const receivableDays = requiredNumber(input.receivableDays, "receivableDays", { min: 0, max: 3000 });
  const payableDays = requiredNumber(input.payableDays, "payableDays", { min: 0, max: 3000 });

  if (inventoryDays === 0 && receivableDays === 0 && payableDays === 0) throw new TypeError("At least one working-capital duration must be positive");
  return { ...presentationText(input), inventoryDays, receivableDays, payableDays };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCashConversionClock(parameters, measureText, options, localize);
  return { body: React.createElement(CashConversionClockBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
