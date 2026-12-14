import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { ZipperBody, layoutZipper } from "./comparison-zipper-joined-open-pairs.jsx";

export const id = "comparison-zipper-joined-open-pairs";

const LIMITS = Object.freeze({ rows: { min: 4, max: 8 }, name: 24, label: 28, remainingLabel: 28 });
const SIDE_KEYS = Object.freeze(["left", "right"]);

export const systemInstruction = `Show how far two sides have been joined, pair by pair, as a zipper: each side is a tape, each row pairs one item of the left side with its counterpart on the right, joined pairs interlock into a closed seam and the pairs still open face each other across a gap. It suits the workstreams of a merger integration, a migration from an old system to a new one, feature parity between two products, or two teams adopting one process.
Give exactly two sides, left then right, each with a distinct name of 1 to ${LIMITS.name} characters. Give remainingLabel, 1 to ${LIMITS.remainingLabel} characters, a lowercase phrase that follows the derived count of open pairs, such as still run separately. Give ${LIMITS.rows.min} to ${LIMITS.rows.max} rows, each with a left label and a right label of 1 to ${LIMITS.label} characters naming that side's counterpart item, and checked: true only when the request states the pair is already joined, false when it is still open. List every joined row first and every open row after, keeping the request's order within each group; at least one row is joined and at least one is open. Labels on one side are distinct. Never infer that a pair is joined, and never invent pairs, counterparts, dates, numbers or percentages; the count of open pairs is derived from the rows.
${presentationInstruction("that names the two sides and what is being joined")}`;

const sideItemSchema = { type: "object", properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label } }, required: ["label"] };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sides: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name } }, required: ["name"] },
    },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    rows: {
      type: "array",
      minItems: LIMITS.rows.min,
      maxItems: LIMITS.rows.max,
      items: { type: "object", properties: { left: sideItemSchema, right: sideItemSchema, checked: { type: "boolean" } }, required: ["left", "right", "checked"] },
    },
  },
  required: ["sides", "remainingLabel", "rows"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validRow(row, index) {
  const field = `rows[${index}]`;
  requireObject(row, field);
  if (typeof row.checked !== "boolean") throw new TypeError(`${field}.checked must state whether the pair is joined as a boolean`);
  const [left, right] = SIDE_KEYS.map((side) => {
    requireObject(row[side], `${field}.${side}`);
    return { label: requiredText(row[side].label, `${field}.${side}.label`, { max: LIMITS.label }) };
  });
  return { left, right, checked: row.checked };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.sides, "sides", { min: 2, max: 2, noun: "sides" });
  const sides = value.sides.map((side, index) => {
    requireObject(side, `sides[${index}]`);
    return { name: requiredText(side.name, `sides[${index}].name`, { max: LIMITS.name }) };
  });
  requireDistinctText(sides.map((side) => side.name), "sides.name");
  requireList(value.rows, "rows", { ...LIMITS.rows, noun: "rows" });
  const rows = value.rows.map(validRow);
  SIDE_KEYS.forEach((side) => requireDistinctText(rows.map((row) => row[side].label), `rows.${side}.label`));
  const joinedCount = rows.filter((row) => row.checked).length;
  if (rows.some((row, index) => row.checked !== index < joinedCount)) throw new TypeError("rows must list every joined pair (checked true) before every open pair, since the closed seam is one unbroken length");
  if (joinedCount === 0 || joinedCount === rows.length) throw new TypeError("rows need at least one joined pair and at least one open pair");
  return { ...presentationText(value), sides, remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }), rows };
}

export function render({ title, subtext, sides, remainingLabel, rows }, { measureText, options }) {
  const layout = layoutZipper({ sides, remainingLabel, rows }, measureText, options);
  return {
    body: React.createElement(ZipperBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
