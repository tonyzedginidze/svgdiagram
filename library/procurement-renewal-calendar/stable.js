import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, calendarDay, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./procurement-renewal-calendar.jsx";

export const id = "procurement-renewal-calendar";
const contractsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 25},
  start: {type: "string", format: "date", minLength: 10, maxLength: 10},
  end: {type: "string", format: "date", minLength: 10, maxLength: 10},
};
export const systemInstruction = `Show overlapping notice windows for contracts or subscriptions on a shared annual clock. Give the four-digit year from 0001 to 9999 and 2–7 contracts. Each has a distinct label of 1–25 characters, a supplied notice date as start and a later renewal date as end. Use real Gregorian YYYY-MM-DD dates, both within the supplied year. Keep contract order and never invent dates or automatic renewal rules. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    year: {type: "string", minLength: 4, maxLength: 4, pattern: "^(?!0000)[0-9]{4}$"},
    contracts: { type: "array", minItems: 2, maxItems: 7, items: { type: "object", additionalProperties: false, properties: contractsFields, required: Object.keys(contractsFields) } },
  },
  required: ["year", "contracts"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const year = requiredText(input.year, "year", { max: 4 });
  const contracts = requireList(input.contracts, "contracts", { min: 2, max: 7, noun: "contracts" }).map((item, i) => {
    const field = `contracts[${i}]`;
    requireKnownFields(item, field, contractsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 25 }),
      start: requiredText(item.start, field + ".start", { max: 10 }),
      end: requiredText(item.end, field + ".end", { max: 10 }),
    };
  });
  requireDistinctText(contracts.map(item => item.label), "contracts labels");

  const first = calendarDay(year+"-01-01","year");
  const last = calendarDay(year+"-12-31","year");
  for(const row of contracts){
    const start = calendarDay(row.start,"notice date"), end = calendarDay(row.end,"renewal date");
    if (start < first || end > last || start >= end) throw new TypeError("Notice must precede renewal and both dates must belong to the supplied year");
  }
  return { ...presentationText(input), year, contracts };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
