import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, presentationInstruction, presentationText, requireKnownFields, segmentsInstruction, segmentsSchema, validSegments,
} from "svgdiagram-ai/kit";
import { LAYER_PERCENT, LatteGlassBody, layoutLatteGlass } from "./layers-latte-glass-strata.jsx";

export const id = "layers-latte-glass-strata";

const SEGMENTS = Object.freeze({ min: 3, max: 6 });

export const systemInstruction = `Extract a complete whole as a sequence of parts and their supplied amounts. If the request gives the sequence from base to topping, keep its first part as segments[0], its second as segments[1], and so on. ${segmentsInstruction(SEGMENTS)} Every segment is at least ${LAYER_PERCENT.min}% of the whole. ${presentationInstruction("that names the whole being mixed")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...segmentsSchema(SEGMENTS) },
  required: ["segments"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, spacing: DESIGN_STYLE_OPTIONS.spacing, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const content = validSegments(input, SEGMENTS);
  const values = content.segments.map(({ value }) => value);
  const parts = decimalIntegerGrid(values).values;
  const total = parts.reduce((sum, part) => sum + part, 0n);
  const minimum = BigInt(LAYER_PERCENT.min) * total;
  parts.forEach((part, index) => {
    if (part * 100n < minimum) {
      const { label } = content.segments[index];
      throw new TypeError(`segments[${index}] "${label}" is below ${LAYER_PERCENT.min}% of the whole`);
    }
  });
  return { ...presentationText(input), ...content };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutLatteGlass(parameters, measureText, chosen, localize);
  return { body: React.createElement(LatteGlassBody, { layout, options: chosen }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
