import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ShareIssuanceDilutionBody, layoutShareIssuanceDilution } from "./finance-share-issuance-dilution.jsx";

export const id = "finance-share-issuance-dilution";
export const systemInstruction = `Compare ownership before and after a single-class share issuance for one company, fund, or cooperative. Give two to four existing holders with distinct names up to 21 characters and whole shares from 1 to 10,000,000. Give newHolder, a different name up to 21 characters, and issuedShares from 1 to 10,000,000 whole shares, all issued to that holder. No existing shares move, convert, split, or expire. Total disc area follows share count and every sector angle follows its share of that total. Use supplied counts only, without inferring price, voting rights, or another class. ${presentationInstruction("that names the issuance and original ownership class")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    holders: {
      "type": "array",
      "minItems": 2,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "shares": {
            "type": "integer",
            "minimum": 1,
            "maximum": 10000000
          }
        },
        "required": [
          "name",
          "shares"
        ]
      }
    },
    newHolder: {"type": "string", "minLength": 1, "maxLength": 21},
    issuedShares: {"type": "integer", "minimum": 1, "maximum": 10000000},
  },
  required: ["holders","newHolder","issuedShares"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const whole=(value,key,schema)=>requiredNumber(value,key,{min:schema.minimum,max:schema.maximum,integer:true});
  const schema=fields.holders.items.properties;
  const holders=requireList(input.holders,"holders",{min:fields.holders.minItems,max:fields.holders.maxItems,noun:"holders"}).map((holder,i)=>{
    const key="holders["+i+"]";
    requireKnownFields(holder,key,schema);
    return {name:requiredText(holder.name,key+".name",{max:schema.name.maxLength}),shares:whole(holder.shares,key+".shares",schema.shares)};
  });
  const newHolder=requiredText(input.newHolder,"newHolder",{max:fields.newHolder.maxLength});
  requireDistinctText([...holders.map(({name})=>name),newHolder],"holder names");
  return {...presentationText(input),holders,newHolder,issuedShares:whole(input.issuedShares,"issuedShares",fields.issuedShares)};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutShareIssuanceDilution(parameters, measureText, options, localize);
  return { body: React.createElement(ShareIssuanceDilutionBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
