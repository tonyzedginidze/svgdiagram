import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ClassificationThresholdTradeoffBody, layoutClassificationThresholdTradeoff } from "./chart-classification-threshold-tradeoff.jsx";

export const id = "chart-classification-threshold-tradeoff";
export const systemInstruction = `Show how a fixed score cutoff flags known positives and negatives, alongside the empirical tradeoff across the observed scores. Use for quality screening, service triage or document review. Give the supplied whole threshold from 0 to 100; scores greater than or equal to the threshold are flagged. Supply distinct positiveLabel and negativeLabel names, each up to 22 characters, for the known outcomes. Give 6 to 12 distinct observed whole scores from 0 to 100. Each observations record has the exact score as value and whole positiveCount and negativeCount from 0 to 1000. Every score has cases, and both classes exist across the sample. Never invent scores, outcomes, counts or claims about future accuracy. ${presentationInstruction("that names the rule being evaluated")}`;
const OUTCOME_LABEL_LENGTH = 22;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    threshold: {"type": "integer", "minimum": 0, "maximum": 100},
    positiveLabel: { type: "string", minLength: 1, maxLength: OUTCOME_LABEL_LENGTH },
    negativeLabel: { type: "string", minLength: 1, maxLength: OUTCOME_LABEL_LENGTH },
    observations: {
      "type": "array",
      "minItems": 6,
      "maxItems": 12,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "value": {
            "type": "integer",
            "minimum": 0,
            "maximum": 100
          },
          "positiveCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000
          },
          "negativeCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000
          }
        },
        "required": [
          "value",
          "positiveCount",
          "negativeCount"
        ]
      }
    },
  },
  required: ["threshold", "positiveLabel", "negativeLabel", "observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const threshold = requiredNumber(input.threshold, "threshold", { min: fields.threshold.minimum, max: fields.threshold.maximum, integer: true });
  const positiveLabel = requiredText(input.positiveLabel, "positiveLabel", { max: OUTCOME_LABEL_LENGTH });
  const negativeLabel = requiredText(input.negativeLabel, "negativeLabel", { max: OUTCOME_LABEL_LENGTH });
  requireDistinctText([positiveLabel, negativeLabel], "known outcome names");
  const schema = fields.observations.items.properties;
  const observations = requireList(input.observations, "observations", { min: fields.observations.minItems, max: fields.observations.maxItems, noun: "observed scores" }).map((entry, i) => {
    const field = "observations[" + i + "]";
    requireKnownFields(entry, field, schema);
    const item = Object.fromEntries(Object.entries(schema).map(([name, bounds]) => [name,
      requiredNumber(entry[name], field + "." + name, { min: bounds.minimum, max: bounds.maximum, integer: true }),
    ]));
    if (!item.positiveCount && !item.negativeCount) throw new TypeError(field + " must include observed cases");
    return item;
  });
  if (new Set(observations.map(({ value }) => value)).size !== observations.length) throw new TypeError("Each exact score needs one record");
  if (!observations.some(({ positiveCount }) => positiveCount) || !observations.some(({ negativeCount }) => negativeCount)) throw new TypeError("Both observed outcome classes are required");
  return { ...presentationText(input), threshold, positiveLabel, negativeLabel, observations };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutClassificationThresholdTradeoff(parameters, measureText, options, localize);
  return { body: React.createElement(ClassificationThresholdTradeoffBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
