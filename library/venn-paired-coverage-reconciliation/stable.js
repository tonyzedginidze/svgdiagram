import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CoverageReconciliationBody, layoutCoverageReconciliation } from "./venn-paired-coverage-reconciliation.jsx";

export const id = "venn-paired-coverage-reconciliation";
export const systemInstruction = `Compare two coverage snapshots for two named sets on a shared population scale. Use for customer channels, program enrollment or contract coverage. Supply exactly two sets in the same order for both periods with distinct labels up to 19 characters. Give exactly two periods in order, each with a distinct label up to 21 characters and four mutually exclusive whole counts. firstOnly, both and secondOnly each range from 1 to 1000000. neither ranges from 0 to 1000000. The two periods refer to the same population size. Never invent counts, infer membership overlap or claim movements between the periods. ${presentationInstruction("that names the coverage population")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sets: {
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
            "maxLength": 19
          }
        },
        "required": [
          "label"
        ]
      }
    },
    periods: {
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
            "maxLength": 21
          },
          "firstOnly": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000000
          },
          "both": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000000
          },
          "secondOnly": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000000
          },
          "neither": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "firstOnly",
          "both",
          "secondOnly",
          "neither"
        ]
      }
    },
  },
  required: ["sets","periods"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const sets = requireList(input.sets, "sets", { min: fields.sets.minItems, max: fields.sets.maxItems, noun: "sets" }).map((entry, i) => {
    const field = "sets[" + i + "]";
    const schema = fields.sets.items.properties;
    requireKnownFields(entry, field, schema);
    return { label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }) };
  });
  const schema = fields.periods.items.properties;
  const periods = requireList(input.periods, "periods", { min: fields.periods.minItems, max: fields.periods.maxItems, noun: "coverage snapshots" }).map((entry, i) => {
    const field = "periods[" + i + "]";
    requireKnownFields(entry, field, schema);
    const counts = Object.fromEntries(["firstOnly", "both", "secondOnly", "neither"].map((key) => [
      key, requiredNumber(entry[key], field + "." + key, { min: schema[key].minimum, max: schema[key].maximum, integer: true }),
    ]));
    return { label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }), ...counts };
  });
  requireDistinctText(sets.map(({ label }) => label), "set labels");
  requireDistinctText(periods.map(({ label }) => label), "period labels");
  const [initial, later] = periods.map(({ firstOnly, both, secondOnly, neither }) => firstOnly + both + secondOnly + neither);
  if (initial !== later) throw new TypeError("The two periods must describe the same population size");
  return { ...presentationText(input), sets, periods };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCoverageReconciliation(parameters, measureText, options, localize);
  return { body: React.createElement(CoverageReconciliationBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
