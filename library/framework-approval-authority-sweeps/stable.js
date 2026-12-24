import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ApprovalAuthoritySweepsBody, layoutApprovalAuthoritySweeps } from "./framework-approval-authority-sweeps.jsx";

export const id = "framework-approval-authority-sweeps";
export const systemInstruction = `Show the independent approval ceilings stated for roles in a spending or procurement policy. Give the supplied unit (1–10 characters) and a whole chart maximum from 2 to 10,000,000 strictly greater than every role ceiling. Supply one to five roles in ascending ceiling order. Each has a distinct name of 1–25 characters and its own supplied whole maximum from 1 to 9,999,999. A role can approve any amount from zero through its ceiling, inclusive. Use only supplied amounts. Never infer signatories, escalation instructions, extra limits, or authority outside the inclusive model. ${presentationInstruction("that names the delegated authority policy")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    maximum: {"type": "integer", "minimum": 2, "maximum": 10000000},
    roles: {
      "type": "array",
      "minItems": 1,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 25
          },
          "maximum": {
            "type": "integer",
            "minimum": 1,
            "maximum": 9999999
          }
        },
        "required": [
          "name",
          "maximum"
        ]
      }
    },
  },
  required: ["unit","maximum","roles"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const whole = (value, field, schema) => requiredNumber(value, field, { min: schema.minimum, max: schema.maximum, integer: true });
  const maximum = whole(input.maximum, "maximum", fields.maximum);
  const unit = requiredText(input.unit,"unit",{max:fields.unit.maxLength});
  const schema = fields.roles.items.properties;
  const roles = requireList(input.roles,"roles",{min:fields.roles.minItems,max:fields.roles.maxItems,noun:"roles"}).map((role,i) => {
    const field = "roles["+i+"]";
    requireKnownFields(role,field,schema);
    return {name:requiredText(role.name,field+".name",{max:schema.name.maxLength}),maximum:whole(role.maximum,field+".maximum",schema.maximum)};
  });
  requireDistinctText(roles.map(({name})=>name),"approval roles");
  if(roles.some((role,i)=>role.maximum>=(roles[i+1]?.maximum??maximum))) throw new TypeError("Role ceilings must strictly increase below the chart maximum");
  return {...presentationText(input),unit,maximum,roles};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutApprovalAuthoritySweeps(parameters, measureText, options, localize);
  return { body: React.createElement(ApprovalAuthoritySweepsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
