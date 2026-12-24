import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireChoice, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ServiceRouteEffortProfilesBody, layoutServiceRouteEffortProfiles } from "./journey-service-route-effort-profiles.jsx";

export const id = "journey-service-route-effort-profiles";
export const systemInstruction = `Give exactly two distinct routes by name, a common timeUnit up to 12 characters and three to five exact ordered sections per route. Each section has an exact group naming its route, a label, kind active or waiting, and positive duration in the common time unit. Each route includes both kinds. Treat activities as consecutive and mutually exclusive within a route; shape length follows duration. Do not infer steps, overlap, utilization or effects outside the supplied model. ${presentationInstruction("that names the two service routes")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    routes: {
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
            "maxLength": 22
          }
        },
        "required": [
          "name"
        ]
      }
    },
    timeUnit: {"type": "string", "minLength": 1, "maxLength": 12},
    sections: {
      "type": "array",
      "minItems": 6,
      "maxItems": 10,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "group": {
            "type": "string",
            "minLength": 1,
            "maxLength": 22
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 25
          },
          "kind": {
            "type": "string",
            "enum": [
              "active",
              "waiting"
            ]
          },
          "duration": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 10000
          }
        },
        "required": [
          "group",
          "label",
          "kind",
          "duration"
        ]
      }
    },
  },
  required: ["routes","timeUnit","sections"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const timeUnit=requiredText(input.timeUnit,"timeUnit",{max:fields.timeUnit.maxLength});
  const route=fields.routes,routeSchema=route.items.properties;
  const routes=requireList(input.routes,"routes",{min:route.minItems,max:route.maxItems}).map((item,i)=>{
    const field="routes["+i+"]";
    requireKnownFields(item,field,routeSchema);
    return {name:requiredExactText(item.name,field+".name",{max:routeSchema.name.maxLength})};
  });
  const names=routes.map(({name})=>name);
  requireDistinctText(names,"route names");
  const list=fields.sections,schema=list.items.properties;
  const sections=requireList(input.sections,"sections",{min:list.minItems,max:list.maxItems}).map((item,i)=>{
    const field="sections["+i+"]";
    requireKnownFields(item,field,schema);
    const group=requiredExactText(item.group,field+".group",{max:schema.group.maxLength});
    if(!names.includes(group)) throw new TypeError(field+" must name an exact supplied route");
    const label=requiredText(item.label,field+".label",{max:schema.label.maxLength});
    const kind=requireChoice(item.kind,field+".kind",schema.kind.enum);
    const duration=requiredNumber(item.duration,field+".duration",{min:schema.duration.minimum,max:schema.duration.maximum});
    return {group,label,kind,duration};
  });
  for(const name of names){
    const stages=sections.filter(({group})=>group===name);
    if(stages.length<3||stages.length>5||new Set(stages.map(({kind})=>kind)).size!==2)
      throw new TypeError(name+" needs three to five sections including active work and waiting");
    requireDistinctText(stages.map(({label})=>label),name+" section labels");
  }
  return {...presentationText(input),timeUnit,routes,sections};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutServiceRouteEffortProfiles(parameters, measureText, options, localize);
  return { body: React.createElement(ServiceRouteEffortProfilesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
