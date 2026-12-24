import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ApprovalQuorumBody, layoutApprovalQuorum } from "./framework-approval-quorum-stacks.jsx";

export const id = "framework-approval-quorum-stacks";
export const systemInstruction = `Extract the complete voting roster before considering which groups qualify. Give every supplied member in source order, including members below the threshold individually and members who appear in no qualifying combination. There are two to four distinct members, with labels of 1–22 characters and supplied whole voteWeight from 1 to 1000. Give the supplied whole threshold, from 1 through the sum of all vote weights. The renderer computes minimally sufficient combinations from this complete roster. Never invent voting members, weights, or conditions. ${presentationInstruction("that names the approval rule")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    threshold: {"type": "integer", "minimum": 1, "maximum": 4000},
    members: {
      "type": "array",
      "description": "Complete supplied voting roster in source order, including low-weight members and members unused in the calculated combinations.",
      "minItems": 2,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 22
          },
          "voteWeight": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000
          }
        },
        "required": [
          "label",
          "voteWeight"
        ]
      }
    },
  },
  required: ["threshold","members"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const schema = fields.members.items.properties;
  const members = requireList(input.members, "members", { min: fields.members.minItems, max: fields.members.maxItems }).map((entry, i) => {
    const field = "members[" + i + "]";
    requireKnownFields(entry, field, schema);
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      voteWeight: requiredNumber(entry.voteWeight, field + ".voteWeight", { min: schema.voteWeight.minimum, max: schema.voteWeight.maximum, integer: true }),
    };
  });
  requireDistinctText(members.map(({ label }) => label), "member labels");
  const total = members.reduce((sum, member) => sum + member.voteWeight, 0);
  const threshold = requiredNumber(input.threshold, "threshold", { min: 1, max: total, integer: true });
  return { ...presentationText(input), threshold, members };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutApprovalQuorum(parameters, measureText, options, localize);
  return { body: React.createElement(ApprovalQuorumBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
