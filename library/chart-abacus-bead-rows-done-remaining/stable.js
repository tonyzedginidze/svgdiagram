import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { AbacusBody, layoutAbacus } from "./chart-abacus-bead-rows-done-remaining.jsx";

export const id = "chart-abacus-bead-rows-done-remaining";

const LIMITS = Object.freeze({ rows: [3, 6], label: 24, heading: 20, unit: 20, denominator: 20 });

export const systemInstruction = `Show small whole-number progress across a few rows as an abacus: one rod per row carrying exactly one bead per unit of that row's total, the done beads slid to the left and the remaining beads resting on the right, so done and remaining are counted rather than estimated and rows compare on one bead pitch. It suits sprint or quota progress by team, seats filled by course, orders picked by warehouse, or checklist items completed by site. Give unit (up to ${LIMITS.unit} characters, a plural noun for what one bead counts, such as stories or seats) only when the request states it; otherwise omit it. Give valueLabel and remainingLabel, each 1–${LIMITS.heading} characters, naming the done and the remaining state in the request's terms, such as Done and Remaining or Filled and Open. Give three to six rows in the request's order. Each row has a distinct label of 1–${LIMITS.label} characters, a value, the whole number of units done from 0 to its denominator, and a denominator, its whole total from 1 to ${LIMITS.denominator}. The diagram derives the remaining amounts, so never add them yourself. Never invent counts: every number comes from the request. ${presentationInstruction("that names what is being counted and the main difference between rows")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    rows: {
      type: "array",
      minItems: LIMITS.rows[0],
      maxItems: LIMITS.rows[1],
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          value: { type: "integer", minimum: 0, maximum: LIMITS.denominator },
          denominator: { type: "integer", minimum: 1, maximum: LIMITS.denominator },
        },
        required: ["label", "value", "denominator"],
      },
    },
  },
  required: ["valueLabel", "remainingLabel", "rows"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validRow(row, index) {
  const field = `rows[${index}]`;
  requireObject(row, field);
  const denominator = requiredNumber(row.denominator, `${field}.denominator`, { min: 1, max: LIMITS.denominator, integer: true });
  return {
    label: requiredText(row.label, `${field}.label`, { max: LIMITS.label }),
    value: requiredNumber(row.value, `${field}.value`, { min: 0, max: denominator, integer: true }),
    denominator,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.rows, "rows", { min: LIMITS.rows[0], max: LIMITS.rows[1], noun: "rows" });
  const rows = value.rows.map(validRow);
  requireDistinctText(rows.map((row) => row.label), "Row labels");
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, remainingLabel], "valueLabel and remainingLabel");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), valueLabel, remainingLabel, rows };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAbacus(parameters, measureText, localize);
  return {
    body: React.createElement(AbacusBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
