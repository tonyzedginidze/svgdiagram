import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, criticalPath, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DeadlineFloatFoldsBody, layoutDeadlineFloatFolds } from "./roadmap-deadline-float-folds.jsx";

export const id = "roadmap-deadline-float-folds";
export const systemInstruction = `Supply three to six unique event IDs and four to seven identified directed activity edges. Each edge has distinct exact event endpoints, a label and positive whole duration in one timeUnit. The network has one source, one sink, and no cycles. All incoming activities must finish before work can leave an event. Supply a deadline at or after the earliest finish, on the same elapsed clock. Latest dates assume the entire dependency model and this deadline. Do not infer resource capacity, actual progress or safe independent rescheduling. ${presentationInstruction("that names the project and the supplied finish deadline")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    timeUnit: {"type": "string", "minLength": 1, "maxLength": 10},
    deadline: {"type": "integer", "minimum": 1, "maximum": 10000},
    nodes: {
      "type": "array",
      "minItems": 3,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 15
          }
        },
        "required": [
          "id"
        ]
      }
    },
    edges: {
      "type": "array",
      "minItems": 4,
      "maxItems": 7,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 15
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 23
          },
          "from": {
            "type": "string",
            "minLength": 1,
            "maxLength": 15
          },
          "to": {
            "type": "string",
            "minLength": 1,
            "maxLength": 15
          },
          "duration": {
            "type": "integer",
            "minimum": 1,
            "maximum": 1000
          }
        },
        "required": [
          "id",
          "label",
          "from",
          "to",
          "duration"
        ]
      }
    },
  },
  required: ["timeUnit","deadline","nodes","edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const whole=(value,key,rule)=>requiredNumber(value,key,{min:rule.minimum,max:rule.maximum,integer:true});
  const exact=(value,key)=>requiredExactText(value,key,{max:fields.nodes.items.properties.id.maxLength});
  const nodes=requireList(input.nodes,"nodes",{min:3,max:6,noun:"events"}).map((item,i)=>{
    const field="nodes["+i+"]";
    requireKnownFields(item,field,fields.nodes.items.properties);
    return {id:exact(item.id,field+".id")};
  });
  const schema=fields.edges.items.properties;
  const edges=requireList(input.edges,"edges",{min:4,max:7,noun:"activities"}).map((item,i)=>{
    const field="edges["+i+"]";
    requireKnownFields(item,field,schema);
    return {id:exact(item.id,field+".id"),from:exact(item.from,field+".from"),to:exact(item.to,field+".to"),
      label:requiredText(item.label,field+".label",{max:schema.label.maxLength}),duration:whole(item.duration,field+".duration",schema.duration)};
  });
  requireDistinctText(edges.map(({label})=>label),"activity labels");
  const deadline=whole(input.deadline,"deadline",fields.deadline);
  const plan=criticalPath({nodes,edges});
  if(deadline<plan.duration) throw new TypeError("The deadline precedes the earliest feasible finish");
  return {...presentationText(input),timeUnit:requiredText(input.timeUnit,"timeUnit",{max:fields.timeUnit.maxLength}),nodes,edges,deadline};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDeadlineFloatFolds(parameters, measureText, options, localize);
  return { body: React.createElement(DeadlineFloatFoldsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
