import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { HORIZONS, ThreeHorizonsBody, layoutThreeHorizons } from "./framework-three-horizons-overlapping-curves-initiatives.jsx";

export const id = "framework-three-horizons-overlapping-curves-initiatives";

export const systemInstruction = `Show McKinsey's three horizons of growth for a portfolio of initiatives: a business, product line, R&D program, public agency or institution balancing today's core, emerging opportunities and future options. The diagram draws three fixed overlapping schematic value-over-time curves in this order: Horizon 1 (the core business, peaking now and declining), Horizon 2 (emerging businesses rising next) and Horizon 3 (future options rising last). Never reorder, merge or add horizons.
Give horizons as exactly three entries in that order. Each has a description of 1–28 characters stating that horizon's focus in the request's subject (such as "Defend and extend the core"), and points: 2–5 initiatives of 1–44 characters each, in the request's order, specific and informative from the request and your own knowledge. Give a name of 1–16 characters for every horizon only when the horizon names must be translated or reworded, otherwise leave names out. Never invent amounts, dates or values; the curves are schematic. ${presentationInstruction("that names the portfolio or organization")}`;

const HORIZON_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: 16 },
  description: { type: "string", minLength: 1, maxLength: 28 },
  points: { type: "array", minItems: 2, maxItems: 5, items: { type: "string", minLength: 1, maxLength: 44 } },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    horizons: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", properties: HORIZON_PROPERTIES, required: ["description", "points"], additionalProperties: false } },
  },
  required: ["horizons"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon") && name !== "alignment")),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHorizon(horizon, index) {
  const field = `horizons[${index}]`;
  requireObject(horizon, field);
  requireKnownFields(horizon, field, HORIZON_PROPERTIES);
  const name = optionalText(horizon.name, `${field}.name`, { max: 16 });
  const description = requiredText(horizon.description, `${field}.description`, { max: 28 });
  requireList(horizon.points, `${field}.points`, { min: 2, max: 5, noun: "initiatives" });
  const points = horizon.points.map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { max: 44 }));
  return { ...(name !== undefined && { name }), description, points };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.horizons, "horizons", { min: HORIZONS.length, max: HORIZONS.length, noun: "horizons" });
  const horizons = value.horizons.map(validHorizon);
  requireAllOrNone(horizons, "name", "Give a name for every horizon or for none");
  if (horizons[0].name !== undefined) requireDistinctText(horizons.map((horizon) => horizon.name), "horizons[].name");
  return { ...presentationText(value), horizons };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutThreeHorizons(parameters, measureText, options, localize);
  return { body: React.createElement(ThreeHorizonsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
