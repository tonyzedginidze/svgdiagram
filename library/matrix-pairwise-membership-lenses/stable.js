import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { MembershipLensesBody, layoutMembershipLenses } from "./matrix-pairwise-membership-lenses.jsx";

export const id = "matrix-pairwise-membership-lenses";
export const systemInstruction = `Give exactly four distinct sets, each with a name up to 18 characters and 1 to 45 distinct member identifiers up to 28 characters. Use the same exact identifier when one member appears in multiple sets. Every entry must be explicitly supplied. Do not guess or unify alternate identifiers. Circle areas and every pairwise intersection are derived from these lists. ${presentationInstruction("that names the membership comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sets: {
      "type": "array",
      "minItems": 4,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "members": {
            "type": "array",
            "minItems": 1,
            "maxItems": 45,
            "items": {
              "type": "string",
              "minLength": 1,
              "maxLength": 28
            }
          }
        },
        "required": [
          "name",
          "members"
        ]
      }
    },
  },
  required: ["sets"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const schema = fields.sets.items.properties;
  const sets = requireList(input.sets, "sets", { min: fields.sets.minItems, max: fields.sets.maxItems }).map((entry, index) => {
    const field = "sets[" + index + "]";
    requireKnownFields(entry, field, schema);
    const name = requiredText(entry.name, field + ".name", { max: schema.name.maxLength });
    const members = requireList(entry.members, field + ".members", { min: schema.members.minItems, max: schema.members.maxItems })
      .map((member, i) => requiredExactText(member, field + ".members[" + i + "]", { max: schema.members.items.maxLength }));
    if (new Set(members).size !== members.length) throw new TypeError(field + ".members must be distinct exact identifiers");
    return { name, members };
  });
  requireDistinctText(sets.map(({ name }) => name), "set names");
  return { ...presentationText(input), sets };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMembershipLenses(parameters, measureText, options, localize);
  return { body: React.createElement(MembershipLensesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
