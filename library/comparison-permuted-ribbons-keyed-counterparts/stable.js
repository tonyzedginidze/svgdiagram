import React from "react";
import {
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
} from "./comparison-permuted-ribbons-keyed-counterparts.jsx";
export const id = "comparison-permuted-ribbons-keyed-counterparts";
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
  label: text(3),
  before: text(36),
  after: text(36),
  column: { type: "integer", minimum: 0, maximum: 3 },
};
const properties = {
  beforeLabel: text(24),
  afterLabel: text(24),
  rows: list(object(rowProperties), 2, 4),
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
export const systemInstruction = `Show two to four exact before/after counterparts as separate identity ribbons, preserving supplied reordering. Give beforeLabel and afterLabel up to 24. Rows each have label as a visible key of one to three capital letters/digits starting with a letter, before and after text up to 36, and column as the zero-based position on the after side. Columns must be a complete permutation of existing row positions, and keys distinct. Give relation up to 80 explaining schematic identity correspondence. Crossings never merge records or imply quantities. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.rows, "rows", {
    min: 2,
    max: 4,
    noun: "counterpart ribbons",
  });
  const rows = value.rows.map((r, i) => {
    const f = `rows[${i}]`;
    requireKnownFields(r, f, rowProperties);
    const label = requiredExactText(r.label, `${f}.label`, { max: 3 });
    if (!/^[A-Z][A-Z0-9]{0,2}$/.test(label))
      throw new TypeError(
        "Ribbon keys must be one to three capital letters/digits starting with a letter",
      );
    if (
      !Number.isInteger(r.column) ||
      r.column < 0 ||
      r.column >= value.rows.length
    )
      throw new TypeError(
        "After position must name an existing zero-based row position",
      );
    return {
      label,
      before: requiredText(r.before, `${f}.before`, { max: 36 }),
      after: requiredText(r.after, `${f}.after`, { max: 36 }),
      column: r.column,
    };
  });
  if (
    new Set(rows.map((r) => r.label)).size !== rows.length ||
    new Set(rows.map((r) => r.column)).size !== rows.length
  )
    throw new TypeError(
      "Ribbon keys and after positions must each be distinct",
    );
  return {
    ...presentationText(value),
    rows,
    beforeLabel: requiredText(value.beforeLabel, "beforeLabel", { max: 24 }),
    afterLabel: requiredText(value.afterLabel, "afterLabel", { max: 24 }),
    relation: requiredText(value.relation, "relation", { max: 80 }),
  };
}
export function render(parameters, { measureText, options }) {
  const measured = layout(parameters, measureText, options);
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
