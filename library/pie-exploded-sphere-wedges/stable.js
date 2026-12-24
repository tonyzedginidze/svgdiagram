import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, presentationInstruction, presentationText, requireKnownFields, segmentsInstruction, segmentsSchema, sharesOf, validSegments,
} from "svgdiagram-ai/kit";
import { ExplodedSphereBody, WEDGE_PERCENT, layoutExplodedSphere } from "./pie-exploded-sphere-wedges.jsx";

export const id = "pie-exploded-sphere-wedges";

const SEGMENTS = Object.freeze({ min: 3, max: 6 });

export const systemInstruction = `Show the parts of one whole as a solid sphere cut through its axis into wedges that are pulled apart so their flat cut faces show, each wedge's angle exactly its share of the whole, with a callout naming each wedge, its value and its share. Use it for budget by department, revenue by region, time by activity, or market share by competitor. ${segmentsInstruction(SEGMENTS)} Every segment is between ${WEDGE_PERCENT.min}% and ${WEDGE_PERCENT.max}% of the whole. ${presentationInstruction("that names the whole")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...segmentsSchema(SEGMENTS) },
  required: ["segments"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const content = validSegments(input, SEGMENTS);
  const amounts = content.segments.map(({ value }) => value);
  const { values } = decimalIntegerGrid(amounts);
  const total = values.reduce((sum, value) => sum + value, 0n);
  const minimum = BigInt(WEDGE_PERCENT.min) * total;
  const maximum = BigInt(WEDGE_PERCENT.max) * total;
  const invalid = values.findIndex((value) => value * 100n < minimum || value * 100n > maximum);
  if (invalid !== -1) {
    const { label } = content.segments[invalid];
    const share = sharesOf(amounts)[invalid];
    throw new TypeError(`segments[${invalid}] "${label}" is ${(share * 100).toFixed(1)}% of the whole; every wedge must be between ${WEDGE_PERCENT.min}% and ${WEDGE_PERCENT.max}%`);
  }
  return { ...presentationText(input), ...content };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutExplodedSphere(parameters, measureText, chosen, localize);
  return { body: React.createElement(ExplodedSphereBody, { layout, options: chosen }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
