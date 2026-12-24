import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PolicyRuleOverlapRegionsBody, layoutPolicyRuleOverlapRegions } from "./matrix-policy-rule-overlap-regions.jsx";

export const id = "matrix-policy-rule-overlap-regions";
export const systemInstruction = `Give two numeric axes with labels and integer minimum and maximum, and exactly three named rectangular ruleRegions. Each has label and integer xLower, xUpper, yLower and yUpper, within the declared axes. Intervals include the lower bound and exclude the upper bound, including at the plotted maximum. A rule matches both intervals together. Treat rules as independently tested with no priority. Distinguish overlap from conflict in outcomes, and show geometric area shares without inferring case frequency. ${presentationInstruction("that names the rule set")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "label": {
          "type": "string",
          "minLength": 1,
          "maxLength": 24
        },
        "minimum": {
          "type": "integer",
          "minimum": -100000,
          "maximum": 100000
        },
        "maximum": {
          "type": "integer",
          "minimum": -100000,
          "maximum": 100000
        }
      },
      "required": [
        "label",
        "minimum",
        "maximum"
      ]
    },
    yAxis: {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "label": {
          "type": "string",
          "minLength": 1,
          "maxLength": 24
        },
        "minimum": {
          "type": "integer",
          "minimum": -100000,
          "maximum": 100000
        },
        "maximum": {
          "type": "integer",
          "minimum": -100000,
          "maximum": 100000
        }
      },
      "required": [
        "label",
        "minimum",
        "maximum"
      ]
    },
    ruleRegions: {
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
            "maxLength": 22
          },
          "xLower": {
            "type": "integer",
            "minimum": -100000,
            "maximum": 100000
          },
          "xUpper": {
            "type": "integer",
            "minimum": -100000,
            "maximum": 100000
          },
          "yLower": {
            "type": "integer",
            "minimum": -100000,
            "maximum": 100000
          },
          "yUpper": {
            "type": "integer",
            "minimum": -100000,
            "maximum": 100000
          }
        },
        "required": [
          "label",
          "xLower",
          "xUpper",
          "yLower",
          "yUpper"
        ]
      }
    },
  },
  required: ["xAxis","yAxis","ruleRegions"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const readBounds = (value, field, limits) => requiredNumber(value, field, { min: limits.minimum, max: limits.maximum, integer: true });
  function readAxis(name) {
    const axis = fields[name].properties;
    const inputAxis = input[name];
    requireKnownFields(inputAxis, name, axis);
    const minimum = readBounds(inputAxis.minimum, name + ".minimum", axis.minimum);
    const maximum = readBounds(inputAxis.maximum, name + ".maximum", axis.maximum);
    if (maximum <= minimum) throw new TypeError(name + " must have positive span");
    return { label: requiredText(inputAxis.label, name + ".label", { max: axis.label.maxLength }), minimum, maximum };
  }
  const xAxis = readAxis("xAxis"), yAxis = readAxis("yAxis");
  const schema = fields.ruleRegions.items.properties;
  const ruleRegions = requireList(input.ruleRegions, "ruleRegions", { min: fields.ruleRegions.minItems, max: fields.ruleRegions.maxItems }).map((entry, i) => {
    const field = "ruleRegions[" + i + "]";
    requireKnownFields(entry, field, schema);
    const label = requiredText(entry.label, field + ".label", { max: schema.label.maxLength });
    const bounds = Object.fromEntries(["xLower", "xUpper", "yLower", "yUpper"].map((key) =>
      [key, readBounds(entry[key], field + "." + key, key.startsWith("x") ? xAxis : yAxis)]));
    if (bounds.xUpper <= bounds.xLower || bounds.yUpper <= bounds.yLower) throw new TypeError(field + " must have positive span on both axes");
    return { label, ...bounds };
  });
  requireDistinctText(ruleRegions.map(({ label }) => label), "rule labels");
  return { ...presentationText(input), xAxis, yAxis, ruleRegions };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPolicyRuleOverlapRegions(parameters, measureText, options, localize);
  return { body: React.createElement(PolicyRuleOverlapRegionsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
