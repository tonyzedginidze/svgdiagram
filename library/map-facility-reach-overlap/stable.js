import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FacilityReachOverlapBody, layoutFacilityReachOverlap } from "./map-facility-reach-overlap.jsx";

export const id = "map-facility-reach-overlap";
export const systemInstruction = `Show two straight-line reach areas on one scaled floor and identify coverage at supplied checkpoints. It suits geometric placement studies for desks, signs and pickup stations. Supply width and depth from 1 to 1,000, one common unit of up to nine characters, exactly two sites with distinct names up to 20 characters, x, y and reachRadius from 1 to 1,000, and 0–6 waypoints with distinct names up to 20 characters and supplied x and y. Coordinates use the upper-left origin and increase right and down. All coordinates must be within the floor and each marked position must be distinct. A location at the supplied radius is included. This model uses straight-line distance only. Do not infer travel, obstructions, accessibility, signal behavior, or suitability. ${presentationInstruction("that names the floor and reach locations")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 9},
    width: {"type": "number", "minimum": 1, "maximum": 1000},
    depth: {"type": "number", "minimum": 1, "maximum": 1000},
    sites: {
      "type": "array",
      "minItems": 2,
      "maxItems": 2,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "x": {
            "type": "number",
            "minimum": 0,
            "maximum": 1000
          },
          "y": {
            "type": "number",
            "minimum": 0,
            "maximum": 1000
          },
          "reachRadius": {
            "type": "number",
            "minimum": 1,
            "maximum": 1000
          }
        },
        "required": [
          "name",
          "x",
          "y",
          "reachRadius"
        ]
      }
    },
    waypoints: {
      "type": "array",
      "minItems": 0,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "x": {
            "type": "number",
            "minimum": 0,
            "maximum": 1000
          },
          "y": {
            "type": "number",
            "minimum": 0,
            "maximum": 1000
          }
        },
        "required": [
          "name",
          "x",
          "y"
        ]
      }
    },
  },
  required: ["unit","width","depth","sites","waypoints"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const number=(value,key,schema)=>requiredNumber(value,key,{min:schema.minimum,max:schema.maximum});
  const width=number(input.width,"width",fields.width),depth=number(input.depth,"depth",fields.depth);
  const unit=requiredText(input.unit,"unit",{max:fields.unit.maxLength});
  const read=(key)=>{
    const list=fields[key],schema=list.items.properties;
    return requireList(input[key],key,{min:list.minItems,max:list.maxItems,noun:key}).map((item,i)=>{
      const field=key+"["+i+"]";
      requireKnownFields(item,field,schema);
      const x=number(item.x,field+".x",{...schema.x,maximum:width}),y=number(item.y,field+".y",{...schema.y,maximum:depth});
      const name=requiredText(item.name,field+".name",{max:schema.name.maxLength});
      return {name,x,y,...(key==="sites"&&{reachRadius:number(item.reachRadius,field+".reachRadius",schema.reachRadius)})};
    });
  };
  const sites=read("sites"),waypoints=read("waypoints");
  requireDistinctText([...sites,...waypoints].map(({name})=>name),"floor mark names");
  const positions=[...sites,...waypoints].map(({x,y})=>JSON.stringify([x,y]));
  if(new Set(positions).size!==positions.length) throw new TypeError("Floor marks must be at distinct supplied coordinates");
  return {...presentationText(input),unit,width,depth,sites,waypoints};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFacilityReachOverlap(parameters, measureText, options, localize);
  return { body: React.createElement(FacilityReachOverlapBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
