import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { LossCoverageBody, layoutLossCoverage } from "./chart-loss-coverage-layer-cut.jsx";

export const id = "chart-loss-coverage-layer-cut";
export const systemInstruction = `Show how each event loss breaks down into retained, covered and above-limit portions under one supplied policy. Use for supplied repair losses, reimbursement scenarios or coverage comparisons under a single per-event layer. Give a common unit up to 12 characters, a retention from 0 to 1000000000, and a limit from 0.01 to 1000000000. Supply 3 to 5 claims with distinct labels up to 16 characters and lossAmount from 0.01 to 1000000000. Apply the supplied retention and limit to each event independently. Never invent policy features, losses or amounts. ${presentationInstruction("that names the covered events or costs")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    retention: {"type": "number", "minimum": 0, "maximum": 1000000000},
    limit: {"type": "number", "minimum": 0.01, "maximum": 1000000000},
    claims: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
          },
          "lossAmount": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 1000000000
          }
        },
        "required": [
          "label",
          "lossAmount"
        ]
      }
    },
  },
  required: ["unit","retention","limit","claims"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const retention = requiredNumber(input.retention, "retention", { min: fields.retention.minimum, max: fields.retention.maximum });
  const limit = requiredNumber(input.limit, "limit", { min: fields.limit.minimum, max: fields.limit.maximum });
  const schema = fields.claims.items.properties;
  const claims = requireList(input.claims, "claims", { min: fields.claims.minItems, max: fields.claims.maxItems, noun: "loss cases" }).map((entry, i) => {
    const field = "claims[" + i + "]";
    requireKnownFields(entry, field, schema);
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      lossAmount: requiredNumber(entry.lossAmount, field + ".lossAmount", { min: schema.lossAmount.minimum, max: schema.lossAmount.maximum }),
    };
  });
  requireDistinctText(claims.map(({ label }) => label), "loss case labels");
  return { ...presentationText(input), unit, retention, limit, claims };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLossCoverage(parameters, measureText, options, localize);
  return { body: React.createElement(LossCoverageBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
