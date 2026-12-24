import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PairedChangeBody, layoutPairedChange } from "./chart-paired-change-diamond.jsx";

export const id = "chart-paired-change-diamond";
export const systemInstruction = `Compare a paired reading's mean and signed change for the same subjects in two conditions. Use for cycle times, paired quality measurements or weight changes. Give distinct beforeLabel and afterLabel names up to 17 characters and a common unit up to 12 characters. Supply 5 to 10 pairs with distinct labels up to 21 characters and both before and after values from -1000000 to 1000000 in the same unit. Preserve every supplied reading, including exact ties. Never invent pairs or infer a cause or favorable direction. ${presentationInstruction("that names the matched observations")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 17},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 17},
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    pairs: {
      "type": "array",
      "minItems": 5,
      "maxItems": 10,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "before": {
            "type": "number",
            "minimum": -1000000,
            "maximum": 1000000
          },
          "after": {
            "type": "number",
            "minimum": -1000000,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "before",
          "after"
        ]
      }
    },
  },
  required: ["beforeLabel","afterLabel","unit","pairs"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const beforeLabel = requiredText(input.beforeLabel, "beforeLabel", { max: fields.beforeLabel.maxLength });
  const afterLabel = requiredText(input.afterLabel, "afterLabel", { max: fields.afterLabel.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "period labels");
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.pairs.items.properties;
  const pairs = requireList(input.pairs, "pairs", { min: fields.pairs.minItems, max: fields.pairs.maxItems, noun: "paired observations" }).map((entry, i) => {
    const field = "pairs[" + i + "]";
    requireKnownFields(entry, field, schema);
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      before: requiredNumber(entry.before, field + ".before", { min: schema.before.minimum, max: schema.before.maximum }),
      after: requiredNumber(entry.after, field + ".after", { min: schema.after.minimum, max: schema.after.maximum }),
    };
  });
  requireDistinctText(pairs.map(({ label }) => label), "pair labels");
  return { ...presentationText(input), beforeLabel, afterLabel, unit, pairs };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPairedChange(parameters, measureText, options, localize);
  return { body: React.createElement(PairedChangeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
