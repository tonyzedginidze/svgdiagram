import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DupontFactorBridgeBody, layoutDupontFactorBridge } from "./finance-dupont-factor-bridge.jsx";

export const id = "finance-dupont-factor-bridge";
const periodsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 20},
  netIncome: {"type": "number", "minimum": -10000000000.0, "maximum": 10000000000.0},
  revenue: {"type": "number", "minimum": 0.001, "maximum": 10000000000.0},
  averageAssets: {"type": "number", "minimum": 0.001, "maximum": 10000000000.0},
  averageEquity: {"type": "number", "minimum": 0.001, "maximum": 10000000000.0},
};
export const systemInstruction = `Reconcile the change in return on equity for a business, division, or reporting entity by substituting the three DuPont factors in order: net margin, asset turnover, and equity multiplier. Give exactly two chronological periods with distinct labels up to 20 characters. For each period give signed netIncome between -10,000,000,000 and 10,000,000,000, and revenue, averageAssets, and averageEquity each from 0.001 to 10,000,000,000. Use the same monetary and accounting basis throughout. Effects depend on the stated substitution order and are derived only from the supplied figures. ${presentationInstruction("that names the entity and periods compared")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: periodsFields, required: Object.keys(periodsFields) } },
  },
  required: ["periods"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const periods = requireList(input.periods, "periods", { min: 2, max: 2, noun: "periods" }).map((item, i) => {
    const field = `periods[${i}]`;
    requireKnownFields(item, field, periodsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 20 }),
      netIncome: requiredNumber(item.netIncome, field + ".netIncome", { min: -10000000000.0, max: 10000000000.0 }),
      revenue: requiredNumber(item.revenue, field + ".revenue", { min: 0.001, max: 10000000000.0 }),
      averageAssets: requiredNumber(item.averageAssets, field + ".averageAssets", { min: 0.001, max: 10000000000.0 }),
      averageEquity: requiredNumber(item.averageEquity, field + ".averageEquity", { min: 0.001, max: 10000000000.0 }),
    };
  });
  requireDistinctText(periods.map(item => item.label), "period labels");
  return { ...presentationText(input), periods };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDupontFactorBridge(parameters, measureText, options, localize);
  return { body: React.createElement(DupontFactorBridgeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
