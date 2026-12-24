import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber,
  requiredText, sumAmountProducts,
} from "svgdiagram-ai/kit";
import { ReorderPolicyBody, layoutReorderPolicy } from "./operations-reorder-policy.jsx";

export const id = "operations-reorder-policy";

export const systemInstruction = `Show on-hand inventory, reorder triggers, and replenishment for stock, parts, or supplies under a continuous-review policy. Give one item unit up to 12 characters, constant demandRate from 0.01 to 1,000,000 units per day, whole delivery quantity from 1 to 10,000,000, supplier leadTime from 0.01 to 1,000 days, and safetyStock from 0 to 10,000,000 units. Lead-time demand stays below one delivery quantity. Deliveries replenish stock immediately by the supplied quantity, and the reorder point is safety stock plus lead-time demand. Use supplied inputs only. ${presentationInstruction("that names the stock and replenishment policy")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    demandRate: {"type": "number", "minimum": 0.01, "maximum": 1000000.0},
    quantity: {"type": "integer", "minimum": 1, "maximum": 10000000.0},
    leadTime: {"type": "number", "minimum": 0.01, "maximum": 1000},
    safetyStock: {"type": "number", "minimum": 0, "maximum": 10000000.0},
  },
  required: ["unit", "demandRate", "quantity", "leadTime", "safetyStock"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 12 });
  const demandRate = requiredNumber(input.demandRate, "demandRate", { min: 0.01, max: 1000000.0 });
  const quantity = requiredNumber(input.quantity, "quantity", { min: 1, max: 10000000.0, integer: true });
  const leadTime = requiredNumber(input.leadTime, "leadTime", { min: 0.01, max: 1000 });
  const safetyStock = requiredNumber(input.safetyStock, "safetyStock", { min: 0, max: 10000000.0 });

  if (sumAmountProducts([[leadTime, demandRate], [-quantity, 1]]) >= 0) {
    throw new TypeError("Supplier lead time must be shorter than a replenishment cycle");
  }
  return { ...presentationText(input), unit, demandRate, quantity, leadTime, safetyStock };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutReorderPolicy(parameters, measureText, options, localize);
  return { body: React.createElement(ReorderPolicyBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
