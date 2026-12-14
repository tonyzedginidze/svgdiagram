import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { LacedEyeletPairsBody, layoutLacedEyeletPairs } from "./comparison-laced-eyelet-pairs.jsx";

export const id = "comparison-laced-eyelet-pairs";

const LIMITS = Object.freeze({ rows: { min: 3, max: 6 }, side: 24, title: 28, description: 80 });

export const systemInstruction = `Show ${LIMITS.rows.min} to ${LIMITS.rows.max} matched pairs as rows of a laced shoe: two columns of eyelet rings tied together by one lace that criss-crosses through every row, each row pairing a left item with a right item. Use for two sides matched row by row: a client's needs and a partner's responses, one team's asks and another team's commitments, business goals and the capabilities behind them, problems and their solutions.
Give leftLabel and rightLabel, the headings of the two columns, 1 to ${LIMITS.side} characters each. Give the rows in order from top to bottom, each with a left and a right item, and each item with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that item is or does for its counterpart. Equal spacing shows order only and the lace's crossings carry no meaning; never invent numbers or dates.
${presentationInstruction("that names the two sides' relationship")}`;

const itemProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const itemSchema = { type: "object", additionalProperties: false, properties: itemProperties, required: ["title", "description"] };
const rowProperties = { left: itemSchema, right: itemSchema };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    rows: { type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, items: { type: "object", additionalProperties: false, properties: rowProperties, required: ["left", "right"] } },
  },
  required: ["leftLabel", "rightLabel", "rows"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validItem(item, path) {
  requireObject(item, path);
  requireKnownFields(item, path, itemProperties);
  return { title: requiredText(item.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(item.description, `${path}.description`, { max: LIMITS.description }) };
}

function validRow(row, index) {
  const path = `rows[${index}]`;
  requireObject(row, path);
  requireKnownFields(row, path, rowProperties);
  return { left: validItem(row.left, `${path}.left`), right: validItem(row.right, `${path}.right`) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const leftLabel = requiredText(value.leftLabel, "leftLabel", { max: LIMITS.side });
  const rightLabel = requiredText(value.rightLabel, "rightLabel", { max: LIMITS.side });
  requireDistinctText([leftLabel, rightLabel], "column headings");
  const rows = requireList(value.rows, "rows", { ...LIMITS.rows, noun: "rows" }).map(validRow);
  requireDistinctText(rows.map((row) => row.left.title), "left titles");
  requireDistinctText(rows.map((row) => row.right.title), "right titles");
  return { ...presentationText(value), leftLabel, rightLabel, rows };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLacedEyeletPairs(parameters, measureText, options);
  return { body: React.createElement(LacedEyeletPairsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
