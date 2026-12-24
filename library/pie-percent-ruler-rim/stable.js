import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, segmentsInstruction,
  segmentsSchema, validSegments,
} from "svgdiagram-ai/kit";
import { RulerPieBody, layoutRulerPie } from "./pie-percent-ruler-rim.jsx";

export const id = "pie-percent-ruler-rim";

const SEGMENTS = Object.freeze({ min: 2, max: 8 });

export const systemInstruction = `Show the parts of one whole as a pie inside a percent ruler: one hundred ticks around the rim, numbered every ten, with a mark where each slice ends, so each share and running total reads off the scale. Use it for a budget by line, revenue by product, votes by option, or time by activity. ${segmentsInstruction(SEGMENTS)} ${presentationInstruction("that names the whole and what divides it")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...segmentsSchema(SEGMENTS) },
  required: ["segments"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  return { ...presentationText(input), ...validSegments(input, SEGMENTS) };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutRulerPie(parameters, measureText, chosen, localize);
  return { body: React.createElement(RulerPieBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
