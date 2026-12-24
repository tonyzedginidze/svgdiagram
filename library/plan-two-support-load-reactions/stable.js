import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SupportReactionsBody, layoutSupportReactions } from "./plan-two-support-load-reactions.jsx";

export const id = "plan-two-support-load-reactions";
export const systemInstruction = `Show an idealized static load and reaction comparison for a beam, platform, or supported shelf. Give platformLength as a whole number from 2 to 100,000, with leftSupport and rightSupport at whole positions in strictly increasing order from zero through platformLength. Give positionUnit and the force unit, each up to 10 characters. Give three to five appliedLoads with distinct labels up to 19 characters, distinct whole loadPosition values at or between the supports, and loadAmount from 0.01 to 1,000,000. Use only the supplied positions and applied forces. The diagram derives the two vertical support reactions without inferring equipment weights, ratings, or safety. ${presentationInstruction("that names the supported platform")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    platformLength: {"type": "integer", "minimum": 2, "maximum": 100000},
    leftSupport: {"type": "integer", "minimum": 0, "maximum": 100000},
    rightSupport: {"type": "integer", "minimum": 1, "maximum": 100000},
    positionUnit: {"type": "string", "minLength": 1, "maxLength": 10},
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    appliedLoads: {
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
          "loadPosition": {
            "type": "integer",
            "minimum": 0,
            "maximum": 100000
          },
          "loadAmount": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "loadPosition",
          "loadAmount"
        ]
      }
    },
  },
  required: ["platformLength","leftSupport","rightSupport","positionUnit","unit","appliedLoads"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const platformLength = requiredNumber(input.platformLength, "platformLength", { min: fields.platformLength.minimum, max: fields.platformLength.maximum, integer: true });
  const leftSupport = requiredNumber(input.leftSupport, "leftSupport", { min: 0, max: platformLength - 1, integer: true });
  const rightSupport = requiredNumber(input.rightSupport, "rightSupport", { min: leftSupport + 1, max: platformLength, integer: true });
  const positionUnit = requiredText(input.positionUnit, "positionUnit", { max: fields.positionUnit.maxLength });
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.appliedLoads.items.properties;
  const appliedLoads = requireList(input.appliedLoads, "appliedLoads", { min: fields.appliedLoads.minItems, max: fields.appliedLoads.maxItems }).map((entry, index) => {
    const field = "appliedLoads[" + index + "]";
    requireKnownFields(entry, field, schema);
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      loadPosition: requiredNumber(entry.loadPosition, field + ".loadPosition", { min: leftSupport, max: rightSupport, integer: true }),
      loadAmount: requiredNumber(entry.loadAmount, field + ".loadAmount", { min: schema.loadAmount.minimum, max: schema.loadAmount.maximum }),
    };
  });
  requireDistinctText(appliedLoads.map(({ label }) => label), "load labels");
  if (new Set(appliedLoads.map(({ loadPosition }) => loadPosition)).size !== appliedLoads.length) throw new TypeError("Load positions must be distinct");
  return { ...presentationText(input), platformLength, leftSupport, rightSupport, positionUnit, unit, appliedLoads };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSupportReactions(parameters, measureText, options, localize);
  return { body: React.createElement(SupportReactionsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
