import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DetourSpliceDistanceBody, layoutDetourSpliceDistance, sharedEnds } from "./map-detour-splice-distance.jsx";

export const id = "map-detour-splice-distance";
export const systemInstruction = `Show two planar routes sharing an approach and exit, with the replaced stretch compared on a shared length ruler. It suits supplied pedestrian paths, service routes and material-handling detours. Supply width and depth of a planar extent and one linear unit. Give 3–9 waypoints with exact ids up to 15 characters, distinct names up to 21 characters and distinct positions measured right and down from the upper-left corner. Supply referencePath and alternatePath as 2–7 exact ordered waypoint IDs each, with no repeats. They share their first and last waypoint and differ in one contiguous stretch, so the interior of the replaced stretch shares no waypoint. All waypoints must occur on at least one route. Paths are supplied straight point-to-point legs. Do not infer road conditions, travel time or routing. ${presentationInstruction("that names the original route and the replacement route")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    width: {"type": "number", "minimum": 1, "maximum": 1000},
    depth: {"type": "number", "minimum": 1, "maximum": 1000},
    waypoints: {
      "type": "array",
      "minItems": 3,
      "maxItems": 9,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 15
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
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
          "id",
          "name",
          "x",
          "y"
        ]
      }
    },
    referencePath: {
      "type": "array",
      "minItems": 2,
      "maxItems": 7,
      "items": {
        "type": "string",
        "minLength": 1,
        "maxLength": 15
      }
    },
    alternatePath: {
      "type": "array",
      "minItems": 2,
      "maxItems": 7,
      "items": {
        "type": "string",
        "minLength": 1,
        "maxLength": 15
      }
    },
  },
  required: ["unit","width","depth","waypoints","referencePath","alternatePath"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const numeric=(value,key,rule)=>requiredNumber(value,key,{min:rule.minimum,max:rule.maximum});
  const width=numeric(input.width,"width",fields.width),depth=numeric(input.depth,"depth",fields.depth);
  const unit=requiredText(input.unit,"unit",{max:fields.unit.maxLength});
  const rule=fields.waypoints.items.properties;
  const readId=(value,key)=>requiredExactText(value,key,{max:rule.id.maxLength});
  const waypoints=requireList(input.waypoints,"waypoints",{min:fields.waypoints.minItems,max:fields.waypoints.maxItems,noun:"waypoints"}).map((point,i)=>{
    const field="waypoints["+i+"]";
    requireKnownFields(point,field,rule);
    return {id:readId(point.id,field+".id"),name:requiredText(point.name,field+".name",{max:rule.name.maxLength}),
      x:numeric(point.x,field+".x",{...rule.x,maximum:width}),y:numeric(point.y,field+".y",{...rule.y,maximum:depth})};
  });
  requireDistinctText(waypoints.map(({name})=>name),"waypoint names");
  if(new Set(waypoints.map(({x,y})=>JSON.stringify([x,y]))).size!==waypoints.length) throw new TypeError("All waypoints must have distinct positions");
  const known=new Set(waypoints.map(({id})=>id));
  if(known.size!==waypoints.length) throw new TypeError("Waypoint IDs must be unique exact values");
  const readPath=(key)=>requireList(input[key],key,{min:2,max:7,noun:"waypoint ids"}).map((value,i)=>{
    const id=readId(value,key+"["+i+"]");
    if(!known.has(id)) throw new TypeError(key+" must reference exact supplied waypoint ids");
    return id;
  });
  const referencePath=readPath("referencePath"),alternatePath=readPath("alternatePath");
  if([referencePath,alternatePath].some((path)=>new Set(path).size!==path.length)) throw new TypeError("A route cannot revisit a waypoint");
  if(new Set([...referencePath,...alternatePath]).size!==waypoints.length) throw new TypeError("Every waypoint must occur on a route");
  const {prefix,suffix}=sharedEnds(referencePath,alternatePath);
  if(!prefix||!suffix) throw new TypeError("The routes must share endpoints and replace one stretch");
  const inner=new Set(referencePath.slice(prefix,-suffix));
  if(alternatePath.slice(prefix,-suffix).some((id)=>inner.has(id))) throw new TypeError("The replaced stretch cannot share any interior waypoints");
  return {...presentationText(input),unit,width,depth,waypoints,referencePath,alternatePath};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDetourSpliceDistance(parameters, measureText, options, localize);
  return { body: React.createElement(DetourSpliceDistanceBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
