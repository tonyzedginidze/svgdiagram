import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctIdentifiers, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HedgedSettlementFanBody, layoutHedgedSettlementFan } from "./finance-hedged-settlement-fan.jsx";

export const id = "finance-hedged-settlement-fan";
export const systemInstruction = `Compare spot-only and partially fixed settlement for an invoice, purchase order, or foreign-currency obligation. Give different foreignUnit and settlementUnit of at most eight characters, foreignAmount from 2 to 10,000,000 whole foreign units, and hedgedAmount from 1 to 9,999,999 whole foreign units and smaller than foreignAmount. Give forwardRate as settlement units per foreign unit. Give three to five scenarios with distinct names up to 19 characters and strictly increasing spotRate values, at least one on each side of the forward rate. All rates range from 0.0001 to 1,000 on the same basis. Spot-only cost uses the entire amount at spot. Partial hedge cost combines the hedged amount at the fixed rate and the remainder at spot. Use supplied values only and exclude fees, timing, and risk predictions. ${presentationInstruction("that names the settlement comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    foreignUnit: {"type": "string", "minLength": 1, "maxLength": 8},
    settlementUnit: {"type": "string", "minLength": 1, "maxLength": 8},
    foreignAmount: {"type": "integer", "minimum": 2, "maximum": 10000000},
    hedgedAmount: {"type": "integer", "minimum": 1, "maximum": 9999999},
    forwardRate: {"type": "number", "minimum": 0.0001, "maximum": 1000},
    scenarios: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          },
          "spotRate": {
            "type": "number",
            "minimum": 0.0001,
            "maximum": 1000
          }
        },
        "required": [
          "name",
          "spotRate"
        ]
      }
    },
  },
  required: ["foreignUnit","settlementUnit","foreignAmount","hedgedAmount","forwardRate","scenarios"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const text=(key)=>requiredText(input[key],key,{max:fields[key].maxLength});
  const numeric=(value,key,schema)=>requiredNumber(value,key,{min:schema.minimum,max:schema.maximum,integer:schema.type==="integer"});
  const foreignUnit=text("foreignUnit"),settlementUnit=text("settlementUnit");
  requireDistinctIdentifiers([foreignUnit,settlementUnit],"foreign and settlement units");
  const foreignAmount=numeric(input.foreignAmount,"foreignAmount",fields.foreignAmount),hedgedAmount=numeric(input.hedgedAmount,"hedgedAmount",fields.hedgedAmount);
  if(hedgedAmount>=foreignAmount) throw new TypeError("hedgedAmount must be smaller than foreignAmount");
  const forwardRate=numeric(input.forwardRate,"forwardRate",fields.forwardRate);
  const schema=fields.scenarios.items.properties;
  const scenarios=requireList(input.scenarios,"scenarios",{min:fields.scenarios.minItems,max:fields.scenarios.maxItems,noun:"scenarios"}).map((item,i)=>{
    const field="scenarios["+i+"]";
    requireKnownFields(item,field,schema);
    return {name:requiredText(item.name,field+".name",{max:schema.name.maxLength}),spotRate:numeric(item.spotRate,field+".spotRate",schema.spotRate)};
  });
  requireDistinctText(scenarios.map(({name})=>name),"scenario names");
  if(!(scenarios[0].spotRate<forwardRate&&scenarios.at(-1).spotRate>forwardRate)||scenarios.some(({spotRate},i)=>i>0&&spotRate<=scenarios[i-1].spotRate))
    throw new TypeError("Scenario rates must strictly increase with cases on both sides of the fixed rate");
  return {...presentationText(input),foreignUnit,settlementUnit,foreignAmount,hedgedAmount,forwardRate,scenarios};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHedgedSettlementFan(parameters, measureText, options, localize);
  return { body: React.createElement(HedgedSettlementFanBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
