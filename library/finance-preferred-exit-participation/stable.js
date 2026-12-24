import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber,
  requiredText, sumAmountProducts,
} from "svgdiagram-ai/kit";
import { PreferredExitParticipationBody, layoutPreferredExitParticipation } from "./finance-preferred-exit-participation.jsx";

export const id = "finance-preferred-exit-participation";

export const systemInstruction = `Compare exit proceeds allocated to common and one non-participating preferred equity class in a sale, acquisition, or liquidation. Give one monetary unit up to 10 characters, contractual preference from 0.001 to 1,000,000,000, fully diluted ownershipPercent from 0.001 to 99.999, chart maximum from 0.01 to 10,000,000,000, and a selected exit value from zero through maximum. Maximum extends beyond the conversion threshold. Amounts represent net distributable proceeds after debt. The preferred class receives the greater of its preference capped by available proceeds and its as-converted share. Use supplied proceeds and terms only, without inferring another class or costs. ${presentationInstruction("that names the exit and equity classes")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    preference: {"type": "number", "minimum": 0.001, "maximum": 1000000000.0},
    ownershipPercent: {"type": "number", "minimum": 0.001, "maximum": 99.999},
    maximum: {"type": "number", "minimum": 0.01, "maximum": 10000000000.0},
    value: {"type": "number", "minimum": 0, "maximum": 10000000000.0},
  },
  required: ["unit", "preference", "ownershipPercent", "maximum", "value"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const preference = requiredNumber(input.preference, "preference", { min: 0.001, max: 1000000000.0 });
  const ownershipPercent = requiredNumber(input.ownershipPercent, "ownershipPercent", { min: 0.001, max: 99.999 });
  const maximum = requiredNumber(input.maximum, "maximum", { min: 0.01, max: 10000000000.0 });
  const value = requiredNumber(input.value, "value", { min: 0, max: 10000000000.0 });

  if (sumAmountProducts([[ownershipPercent, maximum], [-preference, 100]]) <= 0 || value > maximum) {
    throw new TypeError("The plotted range must extend past conversion and include the selected exit");
  }
  return { ...presentationText(input), unit, preference, ownershipPercent, maximum, value };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPreferredExitParticipation(parameters, measureText, options, localize);
  return { body: React.createElement(PreferredExitParticipationBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
