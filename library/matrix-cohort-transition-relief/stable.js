import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TransitionReliefBody, layoutTransitionRelief } from "./matrix-cohort-transition-relief.jsx";

export const id = "matrix-cohort-transition-relief";
export const systemInstruction = `Show the same closed cohort classified by 3 to 4 supplied states at two times. Give each state a valid exact id beginning with a letter, with letters, digits, hyphens or underscores up to 16 characters, and a distinct label up to 16. Give distinct beforeLabel and afterLabel names up to 22 characters. Supply exactly one transition count per ordered state pair, including zero, with from and to exact state ids and counts from 0 to 10000000. Totals and same-state counts are derived. Never invent memberships, counts or missing combinations. ${presentationInstruction("that names the observed cohort and state change")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 22},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 22},
    states: {
      "type": "array",
      "minItems": 3,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_-]{0,15}$",
            "maxLength": 16
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 16
          }
        },
        "required": [
          "id",
          "label"
        ]
      }
    },
    transitions: {
      "type": "array",
      "minItems": 9,
      "maxItems": 16,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "from": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_-]{0,15}$",
            "maxLength": 16
          },
          "to": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_-]{0,15}$",
            "maxLength": 16
          },
          "count": {
            "type": "integer",
            "minimum": 0,
            "maximum": 10000000
          }
        },
        "required": [
          "from",
          "to",
          "count"
        ]
      }
    },
  },
  required: ["beforeLabel","afterLabel","states","transitions"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const beforeLabel = requiredText(input.beforeLabel, "beforeLabel", { max: fields.beforeLabel.maxLength });
  const afterLabel = requiredText(input.afterLabel, "afterLabel", { max: fields.afterLabel.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "stage labels");
  const schema = fields.states.items.properties;
  const states = requireList(input.states, "states", { min: fields.states.minItems, max: fields.states.maxItems }).map((state, i) => {
    const field = "states[" + i + "]";
    requireKnownFields(state, field, schema);
    const id = requiredExactText(state.id, field + ".id", { max: schema.id.maxLength });
    if (!new RegExp(schema.id.pattern).test(id)) throw new TypeError(field + ".id must start with a letter and use letters, digits, underscores or hyphens");
    return { id, label: requiredText(state.label, field + ".label", { max: schema.label.maxLength }) };
  });
  const ids = new Set(states.map(({ id }) => id));
  if (ids.size !== states.length) throw new TypeError("State ids must be distinct");
  requireDistinctText(states.map(({ label }) => label), "state labels");
  const lookup = fields.transitions.items.properties;
  const cells = states.length ** 2;
  const transitions = requireList(input.transitions, "transitions", { min: cells, max: cells }).map((cell, i) => {
    const field = "transitions[" + i + "]";
    requireKnownFields(cell, field, lookup);
    const from = requiredExactText(cell.from, field + ".from", { max: lookup.from.maxLength });
    const to = requiredExactText(cell.to, field + ".to", { max: lookup.to.maxLength });
    if (!ids.has(from) || !ids.has(to)) throw new TypeError(field + " must reference exact supplied states");
    return { from, to, count: requiredNumber(cell.count, field + ".count", { min: lookup.count.minimum, max: lookup.count.maximum, integer: true }) };
  });
  if (new Set(transitions.map(({ from, to }) => from + ":" + to)).size !== cells) throw new TypeError("Supply exactly one count for each ordered state pair");
  if (!transitions.some(({ count }) => count > 0)) throw new TypeError("At least one transition count must be positive");
  return { ...presentationText(input), beforeLabel, afterLabel, states, transitions };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTransitionRelief(parameters, measureText, options, localize);
  return { body: React.createElement(TransitionReliefBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
