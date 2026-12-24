import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { AssemblyClearanceBody, layoutAssemblyClearance } from "./plan-assembly-clearance-cutaways.jsx";

export const id = "plan-assembly-clearance-cutaways";
export const systemInstruction = `Compare three one-axis fit cases for an enclosure, storage slot, or equipment bay. Give one common unit up to 10 characters, the opening's minimum, nominal, and maximum widths, and two to five parts in the order they occupy the opening. Give each part a distinct label up to 18 characters and its minimum, nominal, and maximum widths. All widths range from 0.01 to 10,000 and keep minimum at or below nominal and nominal at or below maximum. The tight case combines the narrowest opening and every widest part. The loose case combines the widest opening and every narrowest part. Use the supplied dimensions only, without inventing tolerances, additional clearance, or a safety margin. ${presentationInstruction("that names the assembly or space")}`;

const DIMENSION = Object.freeze({ type: "number", minimum: 0.01, maximum: 10000 });
const DIMENSIONS = Object.freeze({ minimum: DIMENSION, nominal: DIMENSION, maximum: DIMENSION });
const DIMENSION_KEYS = Object.keys(DIMENSIONS);

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    opening: {
      "type": "object",
      "additionalProperties": false,
      "required": DIMENSION_KEYS,
      "properties": DIMENSIONS
    },
    parts: {
      "type": "array",
      "minItems": 2,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          ...DIMENSIONS
        },
        "required": [
          "label",
          ...DIMENSION_KEYS
        ]
      }
    },
  },
  required: ["unit","opening","parts"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

function dimensions(entry, field) {
  const values = Object.fromEntries(DIMENSION_KEYS.map((name) => [
    name, requiredNumber(entry[name], field + "." + name, { min: DIMENSION.minimum, max: DIMENSION.maximum }),
  ]));
  if (values.minimum > values.nominal || values.nominal > values.maximum) throw new TypeError(field + " dimensions must be in minimum, nominal and maximum order");
  return values;
}

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  requireKnownFields(input.opening, "opening", fields.opening.properties);
  const opening = dimensions(input.opening, "opening");
  const schema = fields.parts.items.properties;
  const parts = requireList(input.parts, "parts", { min: fields.parts.minItems, max: fields.parts.maxItems }).map((entry, i) => {
    const field = "parts[" + i + "]";
    requireKnownFields(entry, field, schema);
    return { label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }), ...dimensions(entry, field) };
  });
  requireDistinctText(parts.map(({ label }) => label), "part labels");
  return { ...presentationText(input), unit, opening, parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAssemblyClearance(parameters, measureText, options, localize);
  return { body: React.createElement(AssemblyClearanceBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
