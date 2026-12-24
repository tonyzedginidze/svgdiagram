import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, segmentsInstruction,
  segmentsSchema, validSegments,
} from "svgdiagram-ai/kit";
import { LENS_LIMITS, LensPieBody, layoutLensPie, smallRun } from "./pie-small-slices-magnifier-lens.jsx";

export const id = "pie-small-slices-magnifier-lens";

const SEGMENTS = Object.freeze({ min: 4, max: 10 });

export const systemInstruction = `Show the parts of one whole as a pie whose small slices are enlarged in a lens beside it, so a long tail of minor parts stays readable. Use it for revenue with minor product lines, spend with small budget lines, or traffic with small sources. ${segmentsInstruction(SEGMENTS)} In the supplied order, every part under ${LENS_LIMITS.small}% of the whole must be next to the others: there are at least two of them, and together they make no more than ${LENS_LIMITS.together}% of the whole. ${presentationInstruction("that names the whole and its small parts")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...segmentsSchema(SEGMENTS) },
  required: ["segments"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const content = validSegments(input, SEGMENTS);
  smallRun(content.segments.map(({ value }) => value));
  return { ...presentationText(input), ...content };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutLensPie(parameters, measureText, chosen, localize);
  return { body: React.createElement(LensPieBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
