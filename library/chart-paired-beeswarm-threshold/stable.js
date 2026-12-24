import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PairedBeeswarmBody, layoutPairedBeeswarm } from "./chart-paired-beeswarm-threshold.jsx";

export const id = "chart-paired-beeswarm-threshold";
export const systemInstruction = `Compare two sampled distributions on one measurement scale against a supplied inclusive upper target. Use for response times, cycle times or production tolerances. Supply a measurement label up to 22 characters and a common unit up to 12 characters. Give two distinct group labels up to 20 characters and 8 to 24 observations per group in samples, each with its exact group label and observed value from -1000000 to 1000000. Preserve every observation, including repeats. Supply one referenceLine with its label up to 20 characters and stated value from -1000000 to 1000000; samples at or below that value qualify. Never invent samples, labels or targets. ${presentationInstruction("that names the two samples")}`;
const SAMPLE_COUNT = Object.freeze({ min: 8, max: 24 });
const GROUP_NAME_LENGTH = 20;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    label: {"type": "string", "minLength": 1, "maxLength": 22},
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    groups: {
      "type": "array",
      "minItems": 2,
      "maxItems": 2,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": GROUP_NAME_LENGTH
          }
        },
        "required": [
          "label"
        ]
      }
    },
    samples: {
      "type": "array",
      "description": "One record for each raw reading explicitly supplied in the request. Preserve duplicates and do not add or interpolate observations.",
      "minItems": 2 * SAMPLE_COUNT.min,
      "maxItems": 2 * SAMPLE_COUNT.max,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "group": {
            "type": "string",
            "minLength": 1,
            "maxLength": GROUP_NAME_LENGTH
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
    referenceLine: {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "label",
        "value"
      ],
      "properties": {
        "label": {
          "type": "string",
          "description": "The exact supplied label for the threshold line.",
          "minLength": 1,
          "maxLength": 20
        },
        "value": {
          "type": "number",
          "minimum": -1000000,
          "maximum": 1000000
        }
      }
    },
  },
  required: ["label","unit","groups","samples","referenceLine"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const label = requiredText(input.label, "label", { max: fields.label.maxLength });
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const groupSchema = fields.groups.items.properties;
  const groups = requireList(input.groups, "groups", { min: fields.groups.minItems, max: fields.groups.maxItems, noun: "groups" }).map((entry, i) => {
    const field = "groups[" + i + "]";
    requireKnownFields(entry, field, groupSchema);
    return { label: requiredExactText(entry.label, field + ".label", { max: groupSchema.label.maxLength }) };
  });
  const names = groups.map(({ label }) => label);
  requireDistinctText(names, "group labels");
  const schema = fields.samples.items.properties;
  const samples = requireList(input.samples, "samples", { min: fields.samples.minItems, max: fields.samples.maxItems, noun: "samples" }).map((entry, i) => {
    const field = "samples[" + i + "]";
    requireKnownFields(entry, field, schema);
    const group = requiredExactText(entry.group, field + ".group", { max: schema.group.maxLength });
    if (!names.includes(group)) throw new TypeError(field + ".group must match a supplied group label");
    return { group, value: requiredNumber(entry.value, field + ".value", { min: schema.value.minimum, max: schema.value.maximum }) };
  });
  for (const name of names) {
    const size = samples.filter(({ group }) => group === name).length;
    if (size < SAMPLE_COUNT.min || size > SAMPLE_COUNT.max) throw new TypeError(`${name} needs ${SAMPLE_COUNT.min} to ${SAMPLE_COUNT.max} observations`);
  }
  const reference = fields.referenceLine.properties;
  requireKnownFields(input.referenceLine, "referenceLine", reference);
  const referenceLine = {
    label: requiredText(input.referenceLine.label, "referenceLine.label", { max: reference.label.maxLength }),
    value: requiredNumber(input.referenceLine.value, "referenceLine.value", { min: reference.value.minimum, max: reference.value.maximum }),
  };
  return { ...presentationText(input), label, unit, groups, samples, referenceLine };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPairedBeeswarm(parameters, measureText, options, localize);
  return { body: React.createElement(PairedBeeswarmBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
