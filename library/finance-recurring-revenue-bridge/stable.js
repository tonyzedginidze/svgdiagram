import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RecurringRevenueBridgeBody, layoutRecurringRevenueBridge, recurringRevenueBalances } from "./finance-recurring-revenue-bridge.jsx";

export const id = "finance-recurring-revenue-bridge";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 28},
  delta: {"type": "number", "minimum": -1000000000.0, "maximum": 1000000000.0},
};
export const systemInstruction = `Reconcile an opening and closing recurring-revenue balance for subscriptions, services, or membership over one period. Give one monetary unit up to 16 characters, distinct beforeLabel and afterLabel up to 24 characters, opening start from 0 to 1,000,000,000, and two to seven mutually exclusive movements in supplied order. Each row has a distinct label up to 28 characters and signed delta from -1,000,000,000 to 1,000,000,000. Running balances stay nonnegative and at least one supplied amount is nonzero. Use only the supplied amounts and consistent revenue scope. Closing recurring revenue and net movement derive from those figures. ${presentationInstruction("that names the recurring-revenue measure and period")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 16},
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 24},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 24},
    start: {"type": "number", "minimum": 0, "maximum": 1000000000.0},
    rows: { type: "array", minItems: 2, maxItems: 7, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "beforeLabel", "afterLabel", "start", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 16 });
  const beforeLabel = requiredText(input.beforeLabel, "beforeLabel", { max: 24 });
  const afterLabel = requiredText(input.afterLabel, "afterLabel", { max: 24 });
  requireDistinctText([beforeLabel, afterLabel], "balance labels");
  const start = requiredNumber(input.start, "start", { min: 0, max: 1000000000.0 });
  const rows = requireList(input.rows, "rows", { min: 2, max: 7, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 28 }),
      delta: requiredNumber(item.delta, field + ".delta", { min: -1000000000.0, max: 1000000000.0 }),
    };
  });
  requireDistinctText(rows.map(item => item.label), "movement labels");
  if (recurringRevenueBalances(start, rows).some((balance) => balance < 0)) throw new TypeError("A movement takes recurring revenue below zero");
  if (!start && rows.every(row => !row.delta)) throw new TypeError("provide at least one measurable revenue balance or movement");
  return { ...presentationText(input), unit, beforeLabel, afterLabel, start, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRecurringRevenueBridge(parameters, measureText, options, localize);
  return { body: React.createElement(RecurringRevenueBridgeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
