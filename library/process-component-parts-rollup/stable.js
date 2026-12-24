import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText, sumAmountProducts,
} from "svgdiagram-ai/kit";
import { ComponentPartsRollupBody, layoutComponentPartsRollup } from "./process-component-parts-rollup.jsx";

export const id = "process-component-parts-rollup";
export const systemInstruction = `Supply two or three assemblies with exact IDs, names and one or two copies each for one finished kit. Supply three to five identified component parts and exactly one componentUses record per used assemblyId and partId pair with the quantity per copy. Every assembly and part must appear in componentUses. Count at most 12 units across all copies of one assembly and at most 12 units of any one part across the finished kit. Units are whole counts, without scrap, substitutions or unlisted parts. ${presentationInstruction("that names the finished kit or assembly")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    assemblies: {
      "type": "array",
      "minItems": 2,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 17
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "quantity": {
            "type": "integer",
            "minimum": 1,
            "maximum": 2
          }
        },
        "required": [
          "id",
          "name",
          "quantity"
        ]
      }
    },
    parts: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 17
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          }
        },
        "required": [
          "id",
          "name"
        ]
      }
    },
    componentUses: {
      "type": "array",
      "minItems": 4,
      "maxItems": 10,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "assemblyId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 17
          },
          "partId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 17
          },
          "quantity": {
            "type": "integer",
            "minimum": 1,
            "maximum": 6
          }
        },
        "required": [
          "assemblyId",
          "partId",
          "quantity"
        ]
      }
    },
  },
  required: ["assemblies","parts","componentUses"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const exact=(value,key)=>requiredExactText(value,key,{max:fields.parts.items.properties.id.maxLength});
  const count=(value,key,rule)=>requiredNumber(value,key,{min:rule.minimum,max:rule.maximum,integer:true});
  const read=(key)=>{
    const list=fields[key],schema=list.items.properties;
    const rows=requireList(input[key],key,{min:list.minItems,max:list.maxItems,noun:key}).map((entry,i)=>{
      const field=key+"["+i+"]";
      requireKnownFields(entry,field,schema);
      const id=exact(entry.id,field+".id"),name=requiredText(entry.name,field+".name",{max:schema.name.maxLength});
      return {id,name,...(schema.quantity&&{quantity:count(entry.quantity,field+".quantity",schema.quantity)})};
    });
    if (new Set(rows.map(({id})=>id)).size !== rows.length) throw new TypeError(key+" ids must be distinct");
    requireDistinctText(rows.map(({name})=>name),key+" names");
    return rows;
  };
  const assemblies=read("assemblies"),parts=read("parts");
  const quantities=new Map(assemblies.map(({id,quantity})=>[id,quantity]));
  const partIds=new Set(parts.map(({id})=>id));
  const seen=new Set(),schema=fields.componentUses.items.properties;
  const componentUses=requireList(input.componentUses,"componentUses",{min:4,max:10,noun:"component uses"}).map((entry,i)=>{
    const field="componentUses["+i+"]";
    requireKnownFields(entry,field,schema);
    const assemblyId=exact(entry.assemblyId,field+".assemblyId"),partId=exact(entry.partId,field+".partId");
    if(!quantities.has(assemblyId)||!partIds.has(partId)) throw new TypeError(field+" must reference exact supplied ids");
    const key=JSON.stringify([assemblyId,partId]);
    if(seen.has(key)) throw new TypeError(field+" repeats an assembly and part pair");
    seen.add(key);
    return {assemblyId,partId,quantity:count(entry.quantity,field+".quantity",schema.quantity)};
  });
  const check=(items,key,noun)=>{
    for(const {id} of items){
      const uses=componentUses.filter((row)=>row[key]===id);
      if(!uses.length) throw new TypeError("Every "+noun+" must occur in componentUses");
      if(sumAmountProducts(uses.map(({quantity,assemblyId})=>[quantity,quantities.get(assemblyId)]))>12)
        throw new TypeError("Use at most 12 units per "+noun+" in a finished kit");
    }
  };
  check(assemblies,"assemblyId","assembly");
  check(parts,"partId","part");
  return {...presentationText(input),assemblies,parts,componentUses};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutComponentPartsRollup(parameters, measureText, options, localize);
  return { body: React.createElement(ComponentPartsRollupBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
