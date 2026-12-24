import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layout,
} from "./chart-nested-progress-arcs-independent-role-key.jsx";
export const id = "chart-nested-progress-arcs-independent-role-key";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});
const list = (items, minItems, maxItems) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
const rowProperties = {
  title: text(24),
  value: { type: "number", minimum: 0, maximum: 100 },
};
const properties = {
  rows: list(object(rowProperties), 3, 5),
  relation: text(80),
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};
export const options = {
  ...Object.fromEntries(
    ["typography", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
};
export const systemInstruction = `Show three to five independent progress shares as nested arcs in supplied outer-to-inner order. Each row has title up to 24 identifying its own role and finite numeric value from zero to100 inclusive. Give relation up to 80 explicitly saying the rings are independent shares, not parts of one total. Every ring uses the same zero angle and270-degree full sweep; zero has no foreground arc and one hundred uses the full track. Preserve exact values; no quality or success inference follows from a percentage. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.rows, "rows", {
    min: 3,
    max: 5,
    noun: "independent progress rings",
  });
  const rows = value.rows.map((r, i) => {
    const f = `rows[${i}]`;
    requireKnownFields(r, f, rowProperties);
    if (
      typeof r.value !== "number" ||
      !Number.isFinite(r.value) ||
      r.value < 0 ||
      r.value > 100
    )
      throw new TypeError(
        `${f}.value must be a finite percentage from zero to one hundred`,
      );
    return {
      title: requiredText(r.title, `${f}.title`, { max: 24 }),
      value: r.value,
    };
  });
  return {
    ...presentationText(value),
    rows,
    relation: requiredText(value.relation, "relation", { max: 80 }),
  };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const measured = layout(parameters, measureText, options, localize);
  return {
    body: React.createElement(Body, { layout: measured, parameters, options }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
