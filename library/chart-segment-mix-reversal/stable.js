import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SegmentMixReversalBody, layoutSegmentMixReversal } from "./chart-segment-mix-reversal.jsx";

export const id = "chart-segment-mix-reversal";
export const systemInstruction = `Compare the success rate of two observed groups overall and within the same three segments, showing each group's population mix. Use for service outcomes, conversion tracking or inspection pass rates. Give distinct leftLabel and rightLabel names up to 21 characters and a common outcomeLabel up to 18 characters. Supply exactly three segments in the supplied order, with distinct labels up to 18 characters. Each record gives whole leftSampleCount and rightSampleCount from 1 to 1000000 and whole leftSuccessCount and rightSuccessCount from 0 to their own sample count. Use the same outcome definition throughout. Never invent counts or infer significance or causation. ${presentationInstruction("that names the two measured groups")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leftLabel: {"type": "string", "minLength": 1, "maxLength": 21},
    rightLabel: {"type": "string", "minLength": 1, "maxLength": 21},
    outcomeLabel: {"type": "string", "minLength": 1, "maxLength": 18},
    segments: {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "leftSampleCount": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000000
          },
          "rightSampleCount": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000000
          },
          "leftSuccessCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          },
          "rightSuccessCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "leftSampleCount",
          "rightSampleCount",
          "leftSuccessCount",
          "rightSuccessCount"
        ]
      }
    },
  },
  required: ["leftLabel","rightLabel","outcomeLabel","segments"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const leftLabel = requiredText(input.leftLabel, "leftLabel", { max: fields.leftLabel.maxLength });
  const rightLabel = requiredText(input.rightLabel, "rightLabel", { max: fields.rightLabel.maxLength });
  const outcomeLabel = requiredText(input.outcomeLabel, "outcomeLabel", { max: fields.outcomeLabel.maxLength });
  requireDistinctText([leftLabel, rightLabel], "variant labels");
  const schema = fields.segments.items.properties;
  const segments = requireList(input.segments, "segments", { min: fields.segments.minItems, max: fields.segments.maxItems, noun: "segments" }).map((item, index) => {
    const field = "segments[" + index + "]";
    requireKnownFields(item, field, schema);
    const label = requiredText(item.label, field + ".label", { max: schema.label.maxLength });
    const counts = Object.fromEntries(Object.entries(schema).filter(([key]) => key !== "label").map(([key, bounds]) => [
      key, requiredNumber(item[key], field + "." + key, { min: bounds.minimum, max: bounds.maximum, integer: true }),
    ]));
    if (counts.leftSuccessCount > counts.leftSampleCount || counts.rightSuccessCount > counts.rightSampleCount) throw new TypeError(field + " must keep successes inside their own sample");
    return { label, ...counts };
  });
  requireDistinctText(segments.map(({ label }) => label), "segment labels");
  return { ...presentationText(input), leftLabel, rightLabel, outcomeLabel, segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSegmentMixReversal(parameters, measureText, options, localize);
  return { body: React.createElement(SegmentMixReversalBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
