import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText, validNumericAxis,
} from "svgdiagram-ai/kit";
import { DumbbellRailsBody, layoutDumbbellRails } from "./chart-isometric-dumbbell-rails-paired-marker-blocks.jsx";

export const id = "chart-isometric-dumbbell-rails-paired-marker-blocks";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const changeProperties = { aspect: text(24), before: { type: "number", minimum: 0 }, after: { type: "number", minimum: 0 } };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: text(16), afterLabel: text(16),
    axis: { ...NUMERIC_AXIS_SCHEMA, additionalProperties: false },
    changes: { type: "array", minItems: 2, maxItems: 3, items: { type: "object", additionalProperties: false, properties: changeProperties, required: Object.keys(changeProperties) } },
  },
  required: ["beforeLabel", "afterLabel", "axis", "changes"],
};

export const systemInstruction = `Compare exactly two supplied observations per item as front-facing solid endpoint blocks on two or three horizontal shared-scale rows. Suitable for before-and-after handling times, customer counts or planned and actual units. Give distinct beforeLabel and afterLabel up to 16 characters naming the two states. Give axis with label up to 24 and an optional supplied unit up to 12 characters. Give two or three changes in source order, each with a distinct aspect up to 24 characters and finite nonnegative before and after values of one comparable quantity. Preserve every value and the supplied order; do not sort, round, infer improvement or invent intermediate observations. Each marker front-center encodes its exact value; depth extends behind that datum, and size and height carry no data. A joining beam shows only the gap. Equal values share one marker containing both state colors, without shifting either supplied position. Never invent numbers, amounts, periods or performance claims. ${presentationInstruction("that names the comparison")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accents: { type: "colors", count: 2, label: "State colors", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.axis, "axis", NUMERIC_AXIS_SCHEMA.properties);
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", { max: 16 });
  const afterLabel = requiredText(value.afterLabel, "afterLabel", { max: 16 });
  requireDistinctText([beforeLabel, afterLabel], "state labels");
  const changes = requireList(value.changes, "changes", { min: 2, max: 3, noun: "paired observations" }).map((entry, index) => {
    const field = `changes[${index}]`;
    requireKnownFields(entry, field, changeProperties);
    return { aspect: requiredText(entry.aspect, `${field}.aspect`, { max: 24 }), before: requiredNumber(entry.before, `${field}.before`, { min: 0 }), after: requiredNumber(entry.after, `${field}.after`, { min: 0 }) };
  });
  requireDistinctText(changes.map(change => change.aspect), "aspects");
  return { ...presentationText(value), beforeLabel, afterLabel, axis: validNumericAxis(value.axis, "axis"), changes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDumbbellRails(parameters, measureText, options, localize);
  return { body: React.createElement(DumbbellRailsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
