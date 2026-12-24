import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PairedMixRingsBody, layoutPairedMixRings } from "./chart-mix-paired-half-rings.jsx";

export const id = "chart-mix-paired-half-rings";
export const systemInstruction = `Compare 3 to 5 exclusive segments of the same population, in supplied order, by whole count and one nonnegative additive value. Give distinct labels up to 19 characters, counts 0 to 1000000000, values 0 to 1000000000000, a countLabel and valueLabel up to 20 characters, and a value unit up to 12 characters. Every half uses its own denominator, both totals must be positive, and a zero-count segment cannot have positive value. Do not invent counts, values or labels. ${presentationInstruction("that names the population and comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    countLabel: {"type": "string", "minLength": 1, "maxLength": 20},
    valueLabel: {"type": "string", "minLength": 1, "maxLength": 20},
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    segments: {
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
            "maxLength": 19
          },
          "count": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000000
          },
          "value": {
            "type": "number",
            "minimum": 0,
            "maximum": 1000000000000
          }
        },
        "required": [
          "label",
          "count",
          "value"
        ]
      }
    },
  },
  required: ["countLabel","valueLabel","unit","segments"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const countLabel = requiredText(input.countLabel, "countLabel", { max: fields.countLabel.maxLength });
  const valueLabel = requiredText(input.valueLabel, "valueLabel", { max: fields.valueLabel.maxLength });
  requireDistinctText([countLabel, valueLabel], "basis labels");
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.segments.items.properties;
  const segments = requireList(input.segments, "segments", { min: fields.segments.minItems, max: fields.segments.maxItems, noun: "segments" }).map((entry, index) => {
    const field = "segments[" + index + "]";
    requireKnownFields(entry, field, schema);
    const label = requiredText(entry.label, field + ".label", { max: schema.label.maxLength });
    const count = requiredNumber(entry.count, field + ".count", { min: schema.count.minimum, max: schema.count.maximum, integer: true });
    const value = requiredNumber(entry.value, field + ".value", { min: schema.value.minimum, max: schema.value.maximum });
    if (!count && value) throw new TypeError(field + " supplies value without members");
    return { label, count, value };
  });
  requireDistinctText(segments.map(({ label }) => label), "segment labels");
  if (!segments.some(({ value }) => value > 0)) throw new TypeError("The additive value must have a positive denominator");
  return { ...presentationText(input), countLabel, valueLabel, unit, segments };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPairedMixRings(parameters, measureText, options, localize);
  return { body: React.createElement(PairedMixRingsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
