import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { FundCashRealizationBody, layoutFundCashRealization } from "./finance-fund-cash-realization.jsx";

export const id = "finance-fund-cash-realization";
const periodsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 14},
  capitalCall: {"type": "number", "minimum": 0, "maximum": 10000000000.0},
  distribution: {"type": "number", "minimum": 0, "maximum": 10000000000.0},
  netAssetValue: {"type": "number", "minimum": 0, "maximum": 10000000000.0},
};
export const systemInstruction = `Compare disclosed cash calls, distributions, cumulative investor net cash, and closing net asset value for a fund or investment vehicle. Give one monetary unit up to 10 characters and 3 to 10 chronological periods with distinct labels up to 14 characters. For each period give capitalCall, distribution, and closing netAssetValue, each from 0 through 10,000,000,000. At least one capital call is positive. Use one investor scope and accounting basis throughout, with no invented cash flows or valuations. The closing NAV and all cash flows use the stated unit. DPI, RVPI, and TVPI divide distributed value, residual value, and their sum by total paid-in capital. ${presentationInstruction("that names the fund and investor scope")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    periods: { type: "array", minItems: 3, maxItems: 10, items: { type: "object", additionalProperties: false, properties: periodsFields, required: Object.keys(periodsFields) } },
  },
  required: ["unit", "periods"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const periods = requireList(input.periods, "periods", { min: 3, max: 10, noun: "periods" }).map((item, i) => {
    const field = `periods[${i}]`;
    requireKnownFields(item, field, periodsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 14 }),
      capitalCall: requiredNumber(item.capitalCall, field + ".capitalCall", { min: 0, max: 10000000000.0 }),
      distribution: requiredNumber(item.distribution, field + ".distribution", { min: 0, max: 10000000000.0 }),
      netAssetValue: requiredNumber(item.netAssetValue, field + ".netAssetValue", { min: 0, max: 10000000000.0 }),
    };
  });
  requireDistinctText(periods.map(item => item.label), "periods labels");

  const paid = sumAmounts(periods.map(({ capitalCall }) => capitalCall));
  if (paid === 0) throw new TypeError("Investor multiples require positive paid-in capital");
  const totalValue = sumAmounts([...periods.map(({ distribution }) => distribution), periods.at(-1).netAssetValue]);
  if (!Number.isFinite(totalValue / paid)) throw new TypeError("Total value relative to paid-in capital is too large for a finite multiple");
  return { ...presentationText(input), unit, periods };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFundCashRealization(parameters, measureText, options, localize);
  return { body: React.createElement(FundCashRealizationBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
