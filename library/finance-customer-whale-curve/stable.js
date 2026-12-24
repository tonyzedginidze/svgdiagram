import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./finance-customer-whale-curve.jsx";

export const id = "finance-customer-whale-curve";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 25},
  value: {"type": "number", "minimum": -1000000000.0, "maximum": 1000000000.0},
};
export const systemInstruction = `Show cumulative contribution across ranked customer accounts, service contracts, or individual business relationships. Give one common monetary unit up to 10 characters and four to twelve rows with distinct account labels up to 25 characters and signed profitability values from -1,000,000,000 through 1,000,000,000. Use one reporting period and cost basis. Net profit must be positive and at least one account makes a loss. The curve and ledger sort from highest to lowest profitability, retaining source order within ties. Use only the supplied amounts, including zeros. ${presentationInstruction("that names the account portfolio and contribution basis")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    rows: { type: "array", minItems: 4, maxItems: 12, items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["unit", "rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const rows = requireList(input.rows, "rows", { min: 4, max: 12, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 25 }),
      value: requiredNumber(item.value, field + ".value", { min: -1000000000.0, max: 1000000000.0 }),
    };
  });
  requireDistinctText(rows.map(item => item.label), "rows labels");

  const total = sumAmounts(rows.map(({ value }) => value));
  if (total <= 0 || !rows.some(({ value }) => value < 0)) throw new TypeError("The curve needs positive net profit and at least one loss-making account");
  const peak = sumAmounts(rows.filter(({ value }) => value > 0).map(({ value }) => value));
  if (!Number.isFinite(peak / total * 100)) throw new TypeError("Peak profit relative to net is too large for a finite percentage");
  return { ...presentationText(input), unit, rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
