import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ScenarioRegretReliefBody, layoutScenarioRegretRelief } from "./matrix-scenario-regret-relief.jsx";

export const id = "matrix-scenario-regret-relief";
export const systemInstruction = `Give three distinct options and three distinct scenarios, each with a name, and all nine costCells. Each costCells row names exact optionName and scenarioName and gives a nonnegative whole cost in the common unit. Cost is minimized. Derive each cell's regret as cost minus the cheapest cost in that same scenario. Do not invent probabilities, ties, or costs. ${presentationInstruction("that names the decision under scenarios")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    options: {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          }
        },
        "required": [
          "name"
        ]
      }
    },
    scenarios: {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          }
        },
        "required": [
          "name"
        ]
      }
    },
    costCells: {
      "type": "array",
      "minItems": 9,
      "maxItems": 9,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "optionName": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          },
          "scenarioName": {
            "type": "string",
            "minLength": 1,
            "maxLength": 19
          },
          "cost": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000000
          }
        },
        "required": [
          "optionName",
          "scenarioName",
          "cost"
        ]
      }
    },
  },
  required: ["unit","options","scenarios","costCells"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", {max: fields.unit.maxLength});
  const names = (key) => requireList(input[key],key,{min:3,max:3}).map((item,i)=>{
    const field = key+"["+i+"]";
    const schema = fields[key].items.properties;
    requireKnownFields(item,field,schema);
    return {name:requiredExactText(item.name,field+".name",{max:schema.name.maxLength})};
  });
  const options = names("options"), scenarios = names("scenarios");
  const optionNames = options.map(({name})=>name), scenarioNames = scenarios.map(({name})=>name);
  requireDistinctText(optionNames,"option names");
  requireDistinctText(scenarioNames,"scenario names");
  const schema = fields.costCells.items.properties;
  const costCells = requireList(input.costCells,"costCells",{min:9,max:9}).map((item,i)=>{
    const field="costCells["+i+"]";
    requireKnownFields(item,field,schema);
    const optionName=requiredExactText(item.optionName,field+".optionName",{max:schema.optionName.maxLength});
    const scenarioName=requiredExactText(item.scenarioName,field+".scenarioName",{max:schema.scenarioName.maxLength});
    if (!optionNames.includes(optionName)||!scenarioNames.includes(scenarioName)) throw new TypeError(field+" needs an exact supplied option and scenario");
    const cost=requiredNumber(item.cost,field+".cost",{min:schema.cost.minimum,max:schema.cost.maximum,integer:true});
    return {optionName,scenarioName,cost};
  });
  if (new Set(costCells.map(({optionName,scenarioName})=>JSON.stringify([optionName,scenarioName]))).size!==9) throw new TypeError("Give each option and scenario pair exactly once");
  return {...presentationText(input),unit,options,scenarios,costCells};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutScenarioRegretRelief(parameters, measureText, options, localize);
  return { body: React.createElement(ScenarioRegretReliefBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
