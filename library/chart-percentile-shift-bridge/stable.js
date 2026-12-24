import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PercentileShiftBody, layoutPercentileShift } from "./chart-percentile-shift-bridge.jsx";

export const id = "chart-percentile-shift-bridge";
export const systemInstruction = `Show changes across matched percentile ranks for two observed samples on the same measurement scale. Use for service times, order values or observed scores. Give distinct beforeLabel and afterLabel names up to 20 characters and a common unit up to 12. Supply 10 to 24 observations per group in samples. Each record gives its exact group label and value from -1000000 to 1000000. Preserve ties and every observation. Percentiles use linear interpolation at equally spaced ranks from the minimum to maximum. Never invent samples or attribute a cause. ${presentationInstruction("that names the sampled distributions")}`;
const GROUP_LABEL_LENGTH = 20;
const SAMPLE_SIZE = Object.freeze({ min: 10, max: 24 });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: { type: "string", minLength: 1, maxLength: GROUP_LABEL_LENGTH },
    afterLabel: { type: "string", minLength: 1, maxLength: GROUP_LABEL_LENGTH },
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    samples: {
      "type": "array",
      "minItems": 2 * SAMPLE_SIZE.min,
      "maxItems": 2 * SAMPLE_SIZE.max,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "group": {
            "type": "string",
            "minLength": 1,
            "maxLength": GROUP_LABEL_LENGTH
          },
          "value": {
            "type": "number",
            "minimum": -1000000,
            "maximum": 1000000
          }
        },
        "required": [
          "group",
          "value"
        ]
      }
    },
  },
  required: ["beforeLabel","afterLabel","unit","samples"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const beforeLabel = requiredExactText(input.beforeLabel, "beforeLabel", { max: fields.beforeLabel.maxLength });
  const afterLabel = requiredExactText(input.afterLabel, "afterLabel", { max: fields.afterLabel.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "sample group labels");
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.samples.items.properties;
  const samples = requireList(input.samples, "samples", { min: fields.samples.minItems, max: fields.samples.maxItems, noun: "observations" }).map((entry, i) => {
    const field = "samples[" + i + "]";
    requireKnownFields(entry, field, schema);
    const group = requiredExactText(entry.group, field + ".group", { max: schema.group.maxLength });
    if (group !== beforeLabel && group !== afterLabel) throw new TypeError(field + ".group must match one of the two supplied labels");
    return { group, value: requiredNumber(entry.value, field + ".value", { min: schema.value.minimum, max: schema.value.maximum }) };
  });
  for (const group of [beforeLabel, afterLabel]) {
    const count = samples.filter((sample) => sample.group === group).length;
    if (count < SAMPLE_SIZE.min || count > SAMPLE_SIZE.max) throw new TypeError(`${group} needs ${SAMPLE_SIZE.min} to ${SAMPLE_SIZE.max} observed values`);
  }
  return { ...presentationText(input), beforeLabel, afterLabel, unit, samples };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPercentileShift(parameters, measureText, options, localize);
  return { body: React.createElement(PercentileShiftBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
