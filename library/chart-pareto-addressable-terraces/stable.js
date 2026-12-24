import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ParetoAddressableTerracesBody, layoutParetoAddressableTerraces } from "./chart-pareto-addressable-terraces.jsx";

export const id = "chart-pareto-addressable-terraces";
export const systemInstruction = `Show how cumulative total cases and the addressable subset grow as ranked causes are included. Use for return reasons, quality defects or service-ticket causes when addressability is supplied. Give 4 to 6 mutually exclusive causes for one complete group of records. Each needs a distinct label up to 21 characters, a whole count from 0 to 1000000, and a whole addressableCount from 0 through its count based on the supplied classification. At least one cause has cases. Keep zero categories and subsets. Causes are plotted in descending total count, with source order preserved for ties. Never invent a count or decide whether a case is addressable. ${presentationInstruction("that names the causes and how the addressable subset was classified")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    causes: {
      "type": "array",
      "minItems": 4,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "count": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          },
          "addressableCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "count",
          "addressableCount"
        ]
      }
    },
  },
  required: ["causes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const list = fields.causes;
  const schema = list.items.properties;
  const causes = requireList(input.causes, "causes", { min: list.minItems, max: list.maxItems, noun: "causes" }).map((cause, i) => {
    const field = `causes[${i}]`;
    requireKnownFields(cause, field, schema);
    const label = requiredText(cause.label, field + ".label", { max: schema.label.maxLength });
    const count = requiredNumber(cause.count, field + ".count", { min: schema.count.minimum, max: schema.count.maximum, integer: true });
    const addressableCount = requiredNumber(cause.addressableCount, field + ".addressableCount", {
      min: schema.addressableCount.minimum, max: count, integer: true,
    });
    return { label, count, addressableCount };
  });
  requireDistinctText(causes.map(({ label }) => label), "cause labels");
  if (causes.every(({ count }) => !count)) throw new TypeError("Supply at least one recorded case");
  return { ...presentationText(input), causes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutParetoAddressableTerraces(parameters, measureText, options, localize);
  return { body: React.createElement(ParetoAddressableTerracesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
