import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DispatchCutoffSortsBody, layoutDispatchCutoffSorts } from "./timeline-dispatch-cutoff-sorts.jsx";

export const id = "timeline-dispatch-cutoff-sorts";
export const systemInstruction = `Supply a timeUnit and two or three named dispatches with strictly increasing cutoff times and strictly increasing departure times on one elapsed clock. Each cutoff is inclusive and at or before its own departure. Supply five to eight distinctly named orders with arrival as each observed readiness time. Assign to the first dispatch whose cutoff is at or after readiness. Orders after the last cutoff stay unassigned. Do not infer dispatch capacity, alternate pickup, business rules, completion or delays. ${presentationInstruction("that names the dispatch schedule")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    timeUnit: {"type": "string", "minLength": 1, "maxLength": 10},
    dispatches: {
      "type": "array",
      "minItems": 2,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          },
          "cutoff": {
            "type": "integer",
            "minimum": 1,
            "maximum": 10000
          },
          "departure": {
            "type": "number",
            "minimum": 0,
            "maximum": 10000
          }
        },
        "required": [
          "name",
          "cutoff",
          "departure"
        ]
      }
    },
    orders: {
      "type": "array",
      "minItems": 5,
      "maxItems": 8,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          },
          "arrival": {
            "type": "number",
            "minimum": 0,
            "maximum": 10000
          }
        },
        "required": [
          "name",
          "arrival"
        ]
      }
    },
  },
  required: ["timeUnit","dispatches","orders"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const read=(key)=>{
    const list=fields[key],schema=list.items.properties;
    const rows=requireList(input[key],key,{min:list.minItems,max:list.maxItems,noun:key}).map((item,i)=>{
      const field=key+"["+i+"]";
      requireKnownFields(item,field,schema);
      const name=requiredText(item.name,field+".name",{max:schema.name.maxLength});
      const pick=(prop)=>requiredNumber(item[prop],field+"."+prop,{min:schema[prop].minimum,max:schema[prop].maximum,integer:schema[prop].type==="integer"});
      return key==="dispatches"?{name,cutoff:pick("cutoff"),departure:pick("departure")}:{name,arrival:pick("arrival")};
    });
    requireDistinctText(rows.map(({name})=>name),key+" names");
    return rows;
  };
  const dispatches=read("dispatches"),orders=read("orders");
  if(dispatches.some(({cutoff,departure},i)=>departure<cutoff||(i>0&&(cutoff<=dispatches[i-1].cutoff||departure<=dispatches[i-1].departure))))
    throw new TypeError("Cutoffs and departures must each strictly increase, with each cutoff at or before its departure");
  return {...presentationText(input),timeUnit:requiredText(input.timeUnit,"timeUnit",{max:fields.timeUnit.maxLength}),dispatches,orders};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDispatchCutoffSorts(parameters, measureText, options, localize);
  return { body: React.createElement(DispatchCutoffSortsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
