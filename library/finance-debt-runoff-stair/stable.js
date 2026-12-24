import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DebtRunoffBody, layoutDebtRunoff } from "./finance-debt-runoff-stair.jsx";

export const id = "finance-debt-runoff-stair";
export const systemInstruction = `Show a complete principal runoff schedule as projected balance steps with a cap for principal maturing in each period. Use for bond maturities, lease principal or installment obligations. Give one common monetary unit up to 12 characters. Give three to six chronological periods, each with a distinct label up to 16 characters and a maturity amount from 0 to 1,000,000,000. Include periods with zero maturities when supplied. At least one maturity is positive. Opening and remaining principal derive from the complete supplied schedule. Preserve all supplied amounts, periods and their order without inferring repayment or refinancing plans. ${presentationInstruction("that names the obligation")}`;
const LIMITS = Object.freeze({ periods: { min: 3, max: 6 }, label: 16, unit: 12, maturity: 1e9 });
const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  maturity: { type: "number", minimum: 0, maximum: LIMITS.maturity },
};

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    periods: {
      type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max,
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: Object.keys(periodProperties) },
    },
  },
  required: ["unit", "periods"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const periods = requireList(input.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map((period, i) => {
    const field = `periods[${i}]`;
    requireKnownFields(period, field, periodProperties);
    return {
      label: requiredText(period.label, `${field}.label`, { max: LIMITS.label }),
      maturity: requiredNumber(period.maturity, `${field}.maturity`, { min: 0, max: LIMITS.maturity }),
    };
  });
  requireDistinctText(periods.map(({ label }) => label), "period labels");
  if (!periods.some(({ maturity }) => maturity > 0)) throw new TypeError("At least one maturity must be positive");
  return { ...presentationText(input), unit, periods };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDebtRunoff(parameters, measureText, options, localize);
  return { body: React.createElement(DebtRunoffBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
