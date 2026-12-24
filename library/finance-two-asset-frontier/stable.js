import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TwoAssetFrontierBody, layoutTwoAssetFrontier, minimumVarianceWeight } from "./finance-two-asset-frontier.jsx";

export const id = "finance-two-asset-frontier";
const assetsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 23},
  expectedReturn: { type: "number", minimum: -99, maximum: 150, description: "Signed expected return in percent units. For example, −4% is -4 and 14% is 14." },
  volatility: { type: "number", minimum: 0.01, maximum: 150, description: "Volatility in percent units. For example, 12% is 12." },
};
export const systemInstruction = `Trace the expected return and volatility of long-only blends of two assets, funds, or sleeves. Give exactly two assets with distinct labels up to 23 characters, different signed expectedReturn values from -99 to 150 percent and positive volatility from 0.01 to 150 percent. Copy every supplied rate in percent units with its original magnitude and sign. For example, use expectedReturn -4 for −4% and volatility 12 for 12%. Use the same horizon for both assets and supply their dimensionless correlation from -0.999 to 0.999 at its stated value. The minimum-variance blend must allocate a positive weight to both. Use only supplied values. The efficient branch leads from minimum variance to the higher expected return, without inferring investor suitability or recommending a mix. ${presentationInstruction("that names the modeled assets and horizon")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    assets: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: assetsFields, required: Object.keys(assetsFields) } },
    correlation: { type: "number", minimum: -0.999, maximum: 0.999, description: "Dimensionless correlation coefficient. Copy the stated value, such as -0.25." },
  },
  required: ["assets", "correlation"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const assets = requireList(input.assets, "assets", { min: 2, max: 2, noun: "assets" }).map((item, i) => {
    const field = `assets[${i}]`;
    requireKnownFields(item, field, assetsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 23 }),
      expectedReturn: requiredNumber(item.expectedReturn, field + ".expectedReturn", { min: -99, max: 150 }),
      volatility: requiredNumber(item.volatility, field + ".volatility", { min: 0.01, max: 150 }),
    };
  });
  requireDistinctText(assets.map(item => item.label), "asset labels");
  const correlation = requiredNumber(input.correlation, "correlation", { min: -0.999, max: 0.999 });

  const [a, b] = assets;
  const weight = minimumVarianceWeight(a.volatility, b.volatility, correlation);
  if (a.expectedReturn === b.expectedReturn || weight <= 0 || weight >= 1) {
    throw new TypeError("Both assets need distinct returns and positive weights at minimum variance");
  }
  return { ...presentationText(input), assets, correlation };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTwoAssetFrontier(parameters, measureText, options, localize);
  return { body: React.createElement(TwoAssetFrontierBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
