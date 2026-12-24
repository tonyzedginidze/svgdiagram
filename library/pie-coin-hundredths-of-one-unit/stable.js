import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requirePercentageTotal,
  requiredText, segmentsSchema, validSegments,
} from "svgdiagram-ai/kit";
import { CoinPieBody, layoutCoinPie } from "./pie-coin-hundredths-of-one-unit.jsx";

export const id = "pie-coin-hundredths-of-one-unit";

const LIMITS = Object.freeze({ segments: { min: 2, max: 7 }, center: 6, unit: 10 });

export const systemInstruction = `Show where each unit of money goes as a coin cut into slices: the coin is one unit, and the slices are its hundredths. Use it for cents of each revenue dollar by cost line, pence of each tax pound by service, or where each budget euro is spent. Give the center, up to ${LIMITS.center} characters, as the coin's face value, such as $1. Give the unit, up to ${LIMITS.unit} characters, naming one hundredth of it in the plural, such as cents. Give ${LIMITS.segments.min} to ${LIMITS.segments.max} segments in the request's order, each with a distinct label up to 28 characters and its value in hundredths of the unit; the values total exactly 100. Values come only from the request: never invent, rescale or round them to reach 100. ${presentationInstruction("that names the unit of money and what divides it")}`;

const { segments: segmentsProperty } = segmentsSchema(LIMITS.segments);
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center, description: "The coin's face value, such as $1." },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "The plural name of one hundredth of the coin, such as cents." },
    segments: segmentsProperty,
  },
  required: ["center", "unit", "segments"],
};

export const options = { accent: { type: "color", label: "Accent", optional: true }, typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const center = requiredText(input.center, "center", { max: LIMITS.center }), unit = requiredText(input.unit, "unit", { max: LIMITS.unit });
  const { segments } = validSegments(input, LIMITS.segments);
  requirePercentageTotal(segments.map(({ value }) => value), "segments");
  return { ...presentationText(input), center, unit, segments };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutCoinPie(parameters, measureText, chosen, localize);
  return { body: React.createElement(CoinPieBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
