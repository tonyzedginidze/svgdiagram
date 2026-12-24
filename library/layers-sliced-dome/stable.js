import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, SEGMENT_LIMITS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, presentationInstruction, presentationText, requireKnownFields, requiredText,
  segmentsInstruction, segmentsSchema, validSegments,
} from "svgdiagram-ai/kit";
import { LAYER_PERCENT, SlicedDomeBody, layoutSlicedDome } from "./layers-sliced-dome.jsx";

export const id = "layers-sliced-dome";

const SEGMENTS = Object.freeze({ min: 3, max: 6 });
const TOTAL_LABEL = 28;

export const systemInstruction = `Show the additive parts of one whole as horizontal strata of a solid half-dome with a wedge cut out, so the cut shows each part as a layer as tall as its share, from the base up, with the derived total on the dome. Use it for revenue by layer from core subscriptions up, a cost stack from infrastructure up, a portfolio from its core holdings up, or headcount from the founding team up. Give totalLabel, 1 to ${TOTAL_LABEL} characters naming what the parts add up to. Give the segments from the base layer up: segments[0] is the base. ${segmentsInstruction(SEGMENTS)} Every segment is at least ${LAYER_PERCENT.min}% of the whole. ${presentationInstruction("that names the whole and how it builds up")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, totalLabel: { type: "string", minLength: 1, maxLength: TOTAL_LABEL }, ...segmentsSchema(SEGMENTS) },
  required: ["totalLabel", "segments"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, accent: { type: "color", label: "Accent", optional: true } };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const totalLabel = requiredText(input.totalLabel, "totalLabel", { max: TOTAL_LABEL });
  const content = validSegments(input, SEGMENTS);
  const parts = decimalIntegerGrid(content.segments.map(({ value }) => value)).values;
  const minimum = BigInt(LAYER_PERCENT.min) * parts.reduce((sum, part) => sum + part, 0n);
  parts.forEach((part, index) => {
    if (part * 100n < minimum) throw new TypeError(`segments[${index}] "${content.segments[index].label}" is below ${LAYER_PERCENT.min}% of the whole, too thin to show as a layer`);
  });
  return { ...presentationText(input), totalLabel, ...content };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutSlicedDome(parameters, measureText, chosen, localize);
  return { body: React.createElement(SlicedDomeBody, { layout, options: chosen }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
