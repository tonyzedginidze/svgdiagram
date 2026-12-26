import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireChoice, requireDistinctIdentifiers, requireDistinctText, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { ReleaseReadinessDecksBody, layoutReleaseReadinessDecks } from "./roadmap-release-readiness-decks.jsx";

export const id = "roadmap-release-readiness-decks";
export const systemInstruction = `Supply exactly three workstreams and three or four ordered stages by ID and name. Give one requirements record for each exact pair of stage ID and workstreamId, with status confirmed, pending, or blocked as reported. All checks are required at each stage. A locally confirmed gate only clears in sequence when every earlier gate also has all checks confirmed. Do not infer release, schedules, severity, owners or missing evidence. ${presentationInstruction("that names the programme or handover under review")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    workstreams: {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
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
    stages: {
      "type": "array",
      "minItems": 3,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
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
    requirements: {
      "type": "array",
      "minItems": 9,
      "maxItems": 12,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "stage": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
          },
          "workstreamId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
          },
          "status": {
            "type": "string",
            "enum": [
              "confirmed",
              "pending",
              "blocked"
            ]
          }
        },
        "required": [
          "stage",
          "workstreamId",
          "status"
        ]
      }
    },
  },
  required: ["workstreams","stages","requirements"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const exact=(value,key)=>requiredExactText(value,key,{max:fields.stages.items.properties.id.maxLength});
  const read=(key)=>{
    const list=fields[key],schema=list.items.properties;
    const items=requireList(input[key],key,{min:list.minItems,max:list.maxItems,noun:key}).map((entry,i)=>{
      const field=key+"["+i+"]";
      requireKnownFields(entry,field,schema);
      return {id:exact(entry.id,field+".id"),name:requiredText(entry.name,field+".name",{max:schema.name.maxLength})};
    });
    requireDistinctIdentifiers(items.map(({id})=>id),key+" ids");
    requireDistinctText(items.map(({name})=>name),key+" names");
    return items;
  };
  const workstreams=read("workstreams"),stages=read("stages");
  const stageIds=new Set(stages.map(({id})=>id)),workstreamIds=new Set(workstreams.map(({id})=>id));
  const seen=new Set(),schema=fields.requirements.items.properties;
  const count=stages.length*workstreams.length;
  const requirements=requireList(input.requirements,"requirements",{min:count,max:count,noun:"stage and workstream checks"}).map((entry,i)=>{
    const field="requirements["+i+"]";
    requireKnownFields(entry,field,schema);
    const stage=exact(entry.stage,field+".stage"),workstreamId=exact(entry.workstreamId,field+".workstreamId");
    if(!stageIds.has(stage)||!workstreamIds.has(workstreamId)) throw new TypeError(field+" must reference exact supplied ids");
    const key=JSON.stringify([stage,workstreamId]);
    if(seen.has(key)) throw new TypeError(field+" repeats a stage and workstream pair");
    seen.add(key);
    return {stage,workstreamId,status:requireChoice(entry.status,field+".status",schema.status.enum)};
  });
  return {...presentationText(input),workstreams,stages,requirements};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutReleaseReadinessDecks(parameters, measureText, options, localize);
  return { body: React.createElement(ReleaseReadinessDecksBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
