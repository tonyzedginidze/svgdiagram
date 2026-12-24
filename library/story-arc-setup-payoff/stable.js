import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./story-arc-setup-payoff.jsx";

export const id = "story-arc-setup-payoff";
const rowsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 32},
  description: { type: "string", minLength: 1, maxLength: 44, description: "The exact supplied payoff for the setup in this same record." },
};
export const systemInstruction = `Each drawn arch joins a setup to its own payoff. The earliest setup returns last. Give two to four setup and payoff pairs in setup order, only for a narrative whose payoffs resolve in reverse order. Use label for the setup and description for its own supplied payoff. Keep each supplied pair together in setup order. The renderer places the payoffs in reverse chronology. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rows: { type: "array", minItems: 2, maxItems: 4, description: "Original setup-payoff pairs in setup order. Keep each supplied payoff attached to its setup.", items: { type: "object", additionalProperties: false, properties: rowsFields, required: Object.keys(rowsFields) } },
  },
  required: ["rows"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rows = requireList(value.rows, "rows", { min: 2, max: 4, noun: "rows" }).map((item, i) => {
    const field = `rows[${i}]`;
    requireKnownFields(item, field, rowsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 32 }),
      description: requiredText(item.description, field + ".description", { max: 44 }),
    };
  });
  requireDistinctText(rows.map(item => item.label), "rows labels");
  return { ...presentationText(value), rows };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
