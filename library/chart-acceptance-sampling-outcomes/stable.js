import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requiredNumber,
} from "svgdiagram-ai/kit";
import { AcceptanceSamplingBody, layoutAcceptanceSampling } from "./chart-acceptance-sampling-outcomes.jsx";

export const id = "chart-acceptance-sampling-outcomes";
export const systemInstruction = `Compare the probability of acceptance over population defect rates with the distribution of the number of defects in a sample. Use for a supplied batch inspection, transaction audit or application screening rule modeled as independent trials. Supply sampleSize from 10 to 80 and acceptanceNumber from 0 to 4; a batch passes when the sampled defect count is at or below that number. Give 3 to 4 distinct defectPercentages in ascending order from 0.0001 to 50 on the 0–100 percentage scale (1% is the number 1). Use only the supplied rule and test rates. Never invent inspection policy, rates or observations. ${presentationInstruction("that names the review or sample plan")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sampleSize: {"type": "integer", "minimum": 10, "maximum": 80},
    acceptanceNumber: {"type": "integer", "minimum": 0, "maximum": 4},
    defectPercentages: {
      "type": "array",
      "description": "Supplied population defect percentages on the 0–100 scale. The value 1 represents 1%.",
      "minItems": 3,
      "maxItems": 4,
      "items": {
        "type": "number",
        "minimum": 0.0001,
        "maximum": 50
      }
    },
  },
  required: ["sampleSize","acceptanceNumber","defectPercentages"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const sampleSize = requiredNumber(input.sampleSize, "sampleSize", { min: fields.sampleSize.minimum, max: fields.sampleSize.maximum, integer: true });
  const acceptanceNumber = requiredNumber(input.acceptanceNumber, "acceptanceNumber", { min: fields.acceptanceNumber.minimum, max: fields.acceptanceNumber.maximum, integer: true });
  const defectPercentages = requireList(input.defectPercentages, "defectPercentages", { min: fields.defectPercentages.minItems, max: fields.defectPercentages.maxItems })
    .map((entry, i) => requiredNumber(entry, "defectPercentages[" + i + "]", { min: fields.defectPercentages.items.minimum, max: fields.defectPercentages.items.maximum }));
  if (defectPercentages.some((rate, i) => i && rate <= defectPercentages[i - 1])) throw new TypeError("Defect rates must be distinct and increasing");
  return { ...presentationText(input), sampleSize, acceptanceNumber, defectPercentages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAcceptanceSampling(parameters, measureText, options, localize);
  return { body: React.createElement(AcceptanceSamplingBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
