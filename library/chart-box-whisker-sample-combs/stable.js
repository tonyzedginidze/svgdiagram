import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BoxWhiskerSampleCombsBody, layoutBoxWhiskerSampleCombs } from "./chart-box-whisker-sample-combs.jsx";

export const id = "chart-box-whisker-sample-combs";
export const systemInstruction = `Compare two sets of observations on the same numerical scale using stacked sample dots with a box and whiskers for each group. Use for delivery times, process variation or measurement error. Give distinct beforeLabel and afterLabel (up to 22 characters each), one common unit (up to 12 characters), and 10 to 24 supplied numeric observations per group. Each samples record has exact group and value from -1000000 to 1000000. Preserve repeated values and extreme values. Never invent observations or infer why any observation is outside the whiskers. ${presentationInstruction("that names the two observed groups")}`;
const GROUP_SIZE = Object.freeze({ min: 10, max: 24 });
const GROUP_LABEL_LENGTH = 22;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: { type: "string", minLength: 1, maxLength: GROUP_LABEL_LENGTH },
    afterLabel: { type: "string", minLength: 1, maxLength: GROUP_LABEL_LENGTH },
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    samples: {
      "type": "array",
      "minItems": 2 * GROUP_SIZE.min,
      "maxItems": 2 * GROUP_SIZE.max,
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
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "sample labels");
  const schema = fields.samples.items.properties;
  const samples = requireList(input.samples, "samples", { min: fields.samples.minItems, max: fields.samples.maxItems, noun: "observations" }).map((item, i) => {
    const field = "samples[" + i + "]";
    requireKnownFields(item, field, schema);
    const group = requiredExactText(item.group, field + ".group", { max: schema.group.maxLength });
    if (group !== beforeLabel && group !== afterLabel) throw new TypeError(field + " must name an exact sample group");
    const value = requiredNumber(item.value, field + ".value", { min: schema.value.minimum, max: schema.value.maximum });
    return { group, value };
  });
  for (const name of [beforeLabel, afterLabel]) {
    const length = samples.filter(({ group }) => group === name).length;
    if (length < GROUP_SIZE.min || length > GROUP_SIZE.max) throw new TypeError(`${name} needs ${GROUP_SIZE.min} to ${GROUP_SIZE.max} observations`);
  }
  return { ...presentationText(input), beforeLabel, afterLabel, unit, samples };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBoxWhiskerSampleCombs(parameters, measureText, options, localize);
  return { body: React.createElement(BoxWhiskerSampleCombsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
