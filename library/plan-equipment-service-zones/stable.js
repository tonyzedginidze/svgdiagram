import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireChoice, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { EquipmentServiceZonesBody, layoutEquipmentServiceZones, floorBounds, footprintOverlap } from "./plan-equipment-service-zones.jsx";

export const id = "plan-equipment-service-zones";
export const systemInstruction = `Show where service clearances in a room, workshop bay, or equipment enclosure overlap other bodies or extend beyond a wall. Give the rectangular room width and depth from 0.1 to 1,000, and one shared linear unit up to nine characters. Give two or three equipment footprints and zero to three fixed obstacles. All rectangles use upper-left x and y from 0 to 1,000, extend right by width and down by depth from 0.1 to 1,000, and have distinct names up to 22 characters. They fit the room and their interiors do not overlap. For each equipment footprint include accessSide (north, east, south, or west) and serviceDepth from 0.1 to 1,000, measured outward perpendicular to its full access face. Only supplied positions and service depths are used. Positive-area overlap with a different body or beyond the room is a conflict. Shared empty space or edge contact is allowed. Do not infer mandated clearance or suitability. ${presentationInstruction("that names the room and the equipment service access comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 9},
    width: {"type": "number", "minimum": 0.1, "maximum": 1000},
    depth: {"type": "number", "minimum": 0.1, "maximum": 1000},
    equipment: {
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
            "maxLength": 22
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
          "width": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 1000
          },
          "depth": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 1000
          },
          "accessSide": {
            "type": "string",
            "enum": [
              "north",
              "east",
              "south",
              "west"
            ]
          },
          "serviceDepth": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 1000
          }
        },
        "required": [
          "name",
          "x",
          "y",
          "width",
          "depth",
          "accessSide",
          "serviceDepth"
        ]
      }
    },
    obstacles: {
      "type": "array",
      "minItems": 0,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 22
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
          "width": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 1000
          },
          "depth": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 1000
          }
        },
        "required": [
          "name",
          "x",
          "y",
          "width",
          "depth"
        ]
      }
    },
  },
  required: ["unit","width","depth","equipment","obstacles"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const num=(value,key,rule)=>requiredNumber(value,key,{min:rule.minimum,max:rule.maximum});
  const unit=requiredText(input.unit,"unit",{max:fields.unit.maxLength});
  const width=num(input.width,"width",fields.width),depth=num(input.depth,"depth",fields.depth);
  const read=(key)=>{
    const list=fields[key],schema=list.items.properties;
    return requireList(input[key],key,{min:list.minItems,max:list.maxItems,noun:key}).map((item,i)=>{
      const field=key+"["+i+"]";
      requireKnownFields(item,field,schema);
      const name=requiredText(item.name,field+".name",{max:schema.name.maxLength});
      const values=Object.fromEntries(["x","y","width","depth"].map((prop)=>[prop,num(item[prop],field+"."+prop,schema[prop])]));
      const bounds=floorBounds(values);
      if(bounds.right>width||bounds.bottom>depth) throw new TypeError(field+" must fit inside the room");
      return {name,...values,...(key==="equipment"&&{
        accessSide:requireChoice(item.accessSide,field+".accessSide",schema.accessSide.enum),serviceDepth:num(item.serviceDepth,field+".serviceDepth",schema.serviceDepth),
      })};
    });
  };
  const equipment=read("equipment"),obstacles=read("obstacles");
  const solids=[...equipment,...obstacles];
  requireDistinctText(solids.map(({name})=>name),"floor item names");
  const bounds=solids.map(floorBounds);
  if(bounds.some((rect,i)=>bounds.slice(i+1).some((other)=>footprintOverlap(rect,other)))) throw new TypeError("Bodies and fixed obstacles cannot overlap in the input plan");
  return {...presentationText(input),unit,width,depth,equipment,obstacles};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutEquipmentServiceZones(parameters, measureText, options, localize);
  return { body: React.createElement(EquipmentServiceZonesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
