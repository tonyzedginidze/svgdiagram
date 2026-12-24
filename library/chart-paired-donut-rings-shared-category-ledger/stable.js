import React from "react";
import {
  englishLabels,
  sumAmounts,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layout,
} from "./chart-paired-donut-rings-shared-category-ledger.jsx";
export const id = "chart-paired-donut-rings-shared-category-ledger";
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
  id: text(20),
  title: text(24),
  before: { type: "number", minimum: 0 },
  after: { type: "number", minimum: 0 },
};
const properties = {
  beforeLabel: text(20),
  afterLabel: text(20),
  totalLabel: text(20),
  unit: text(20),
  rows: list(object(rowProperties), 2, 6),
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
export const systemInstruction = `Show two composition snapshots as inner-before and outer-after donut rings with the same exact category keys. Give beforeLabel, afterLabel, totalLabel and unit up to 20 characters. Give two to six rows each with distinct opaque id up to 20, title up to 24, and finite nonnegative numeric before/after amounts. Derive each total independently and its ring shares from that snapshot. Keep supplied zero values; a zero-total snapshot draws an empty ring and total zero, not invented shares. Do not force totals equal or infer category mapping from similar names. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.rows, "rows", { min: 2, max: 6, noun: "categories" });
  const rows = value.rows.map((r, i) => {
    const f = `rows[${i}]`;
    requireKnownFields(r, f, rowProperties);
    for (const k of ["before", "after"])
      if (typeof r[k] !== "number" || !Number.isFinite(r[k]) || r[k] < 0)
        throw new TypeError(`${f}.${k} must be a finite nonnegative amount`);
    return {
      id: requiredExactText(r.id, `${f}.id`, { max: 20 }),
      title: requiredText(r.title, `${f}.title`, { max: 24 }),
      before: r.before,
      after: r.after,
    };
  });
  if (new Set(rows.map((r) => r.id)).size !== rows.length)
    throw new TypeError("Category ids must differ");
  for (const key of ["before", "after"])
    if (!Number.isFinite(sumAmounts(rows.map((r) => r[key]))))
      throw new TypeError(`${key} amounts must sum to a finite snapshot total`);
  return {
    ...presentationText(value),
    rows,
    beforeLabel: requiredText(value.beforeLabel, "beforeLabel", { max: 20 }),
    afterLabel: requiredText(value.afterLabel, "afterLabel", { max: 20 }),
    totalLabel: requiredText(value.totalLabel, "totalLabel", { max: 20 }),
    unit: requiredText(value.unit, "unit", { max: 20 }),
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
