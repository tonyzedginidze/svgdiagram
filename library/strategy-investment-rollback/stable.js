import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./strategy-investment-rollback.jsx";

export const id = "strategy-investment-rollback";
const choicesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 23},
};
const outcomesFields = {
  choice: {"type": "string", "minLength": 1, "maxLength": 23},
  label: {"type": "string", "minLength": 1, "maxLength": 26},
  probability: {"type": "number", "minimum": 0.01, "maximum": 100},
  value: {"type": "number", "minimum": -10000000000.0, "maximum": 10000000000.0},
};
export const systemInstruction = `Compare expected monetary values for supplied alternatives with exhaustive, mutually exclusive outcomes. Give the common monetary unit (1–10 characters) and 2–4 choices with distinct labels (1–23 characters). Give 4–16 outcomes in total and 2–5 per choice. Each outcome gives the exact choice label, an outcome label (1–26 characters), its supplied probability (0.01–100 percent), and signed net payoff from -10,000,000,000 to 10,000,000,000 in the common unit. Each choice's probabilities must total exactly 100. Never invent a payoff, probability or outcome. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    choices: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: choicesFields, required: Object.keys(choicesFields) } },
    outcomes: { type: "array", minItems: 4, maxItems: 16, items: { type: "object", additionalProperties: false, properties: outcomesFields, required: Object.keys(outcomesFields) } },
  },
  required: ["unit", "choices", "outcomes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const unit = requiredText(input.unit, "unit", { max: 10 });
  const choices = requireList(input.choices, "choices", { min: 2, max: 4, noun: "choices" }).map((item, i) => {
    const field = `choices[${i}]`;
    requireKnownFields(item, field, choicesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 23 }),
    };
  });
  requireDistinctText(choices.map(item => item.label), "choices labels");
  const outcomes = requireList(input.outcomes, "outcomes", { min: 4, max: 16, noun: "outcomes" }).map((item, i) => {
    const field = `outcomes[${i}]`;
    requireKnownFields(item, field, outcomesFields);
    return {
      choice: requiredExactText(item.choice, field + ".choice", { max: 23 }),
      label: requiredText(item.label, field + ".label", { max: 26 }),
      probability: requiredNumber(item.probability, field + ".probability", { min: 0.01, max: 100 }),
      value: requiredNumber(item.value, field + ".value", { min: -10000000000.0, max: 10000000000.0 }),
    };
  });
  if(outcomes.some(o=>!choices.some(c=>c.label===o.choice))) throw new TypeError("outcomes must refer to a decision alternative");
  for(const c of choices){const branch=outcomes.filter(o=>o.choice===c.label);
    if(branch.length<2||branch.length>5||!equalAmountSums(branch.map(({probability})=>probability),[100])) {
      throw new TypeError("Each option needs two to five outcomes whose probabilities total exactly 100%");
    }
    requireDistinctText(branch.map(({ label }) => label), `outcome labels for ${c.label}`);
  }
  return { ...presentationText(input), unit, choices, outcomes };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
