import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TimeOfUseEnergyClocksBody, layoutTimeOfUseEnergyClocks } from "./cycle-time-of-use-energy-clocks.jsx";

export const id = "cycle-time-of-use-energy-clocks";
export const systemInstruction = `Give exact distinct beforeLabel and afterLabel and a priceUnit label. Provide 2 to 5 tariffPeriods covering exactly hours 0 through 24 in ascending order, with whole start, end and nonnegative unitPrice in the supplied priceUnit per kWh. Give 2 to 12 loadIntervals, each with exact group, whole start and end within the same 24-hour clock, and positive power in kW. Keep intervals disjoint within each group; omitted hours are idle. Every group has at least one interval. Compute energy and variable charge only. Preserve supplied data and infer no tariff, demand charge, currency conversion or schedule constraints. ${presentationInstruction("that names the load schedules")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 21},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 21},
    priceUnit: {"type": "string", "minLength": 1, "maxLength": 11},
    tariffPeriods: {
      "type": "array",
      "minItems": 2,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "start": {
            "type": "integer",
            "minimum": 0,
            "maximum": 23
          },
          "end": {
            "type": "integer",
            "minimum": 1,
            "maximum": 24
          },
          "unitPrice": {
            "type": "number",
            "minimum": 0,
            "maximum": 1000
          }
        },
        "required": [
          "start",
          "end",
          "unitPrice"
        ]
      }
    },
    loadIntervals: {
      "type": "array",
      "minItems": 2,
      "maxItems": 12,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "group": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "start": {
            "type": "integer",
            "minimum": 0,
            "maximum": 23
          },
          "end": {
            "type": "integer",
            "minimum": 1,
            "maximum": 24
          },
          "power": {
            "type": "number",
            "minimum": 0.001,
            "maximum": 10000
          }
        },
        "required": [
          "group",
          "start",
          "end",
          "power"
        ]
      }
    },
  },
  required: ["beforeLabel","afterLabel","priceUnit","tariffPeriods","loadIntervals"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const beforeLabel=requiredExactText(input.beforeLabel,"beforeLabel",{max:fields.beforeLabel.maxLength});
  const afterLabel=requiredExactText(input.afterLabel,"afterLabel",{max:fields.afterLabel.maxLength});
  requireDistinctText([beforeLabel,afterLabel],"schedule labels");
  const priceUnit=requiredText(input.priceUnit,"priceUnit",{max:fields.priceUnit.maxLength});
  const parse=(key,role,readExtra)=>{
    const field=fields[key], schema=field.items.properties;
    return requireList(input[key],key,{min:field.minItems,max:field.maxItems}).map((item,i)=>{
      const name=key+"["+i+"]";
      requireKnownFields(item,name,schema);
      const start=requiredNumber(item.start,name+".start",{min:schema.start.minimum,max:schema.start.maximum,integer:true});
      const end=requiredNumber(item.end,name+".end",{min:start+1,max:schema.end.maximum,integer:true});
      const extra=requiredNumber(item[role],name+"."+role,{min:schema[role].minimum,max:schema[role].maximum});
      return {start,end,[role]:extra,...(readExtra?readExtra(item,name,schema):{})};
    });
  };
  const tariffPeriods=parse("tariffPeriods","unitPrice");
  if(tariffPeriods.some(({start},i)=>start!==(tariffPeriods[i-1]?.end??0))||tariffPeriods.at(-1).end!==24)
    throw new TypeError("Tariff periods must cover 0 through 24 without gaps or overlaps");
  const loadIntervals=parse("loadIntervals","power",(item,name,schema)=>{
    const group=requiredExactText(item.group,name+".group",{max:schema.group.maxLength});
    if(group!==beforeLabel&&group!==afterLabel) throw new TypeError(name+" must name an exact schedule");
    return {group};
  });
  for(const name of [beforeLabel,afterLabel]){
    const periods=loadIntervals.filter(({group})=>group===name).sort((a,b)=>a.start-b.start);
    if(!periods.length||periods.some(({start},i)=>i>0&&start<periods[i-1].end)) throw new TypeError(name+" needs non-overlapping load intervals");
  }
  return {...presentationText(input),beforeLabel,afterLabel,priceUnit,tariffPeriods,loadIntervals};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTimeOfUseEnergyClocks(parameters, measureText, options, localize);
  return { body: React.createElement(TimeOfUseEnergyClocksBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
