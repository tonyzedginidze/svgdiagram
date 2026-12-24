import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredText, segmentsInstruction,
  segmentsSchema, sharesOf, validSegments,
} from "svgdiagram-ai/kit";
import { CakeSliceBody, MIN_LAYER_SHARE, layoutCakeSlice } from "./layers-cake-slice-strata.jsx";

export const id = "layers-cake-slice-strata";

const SEGMENTS = Object.freeze({ min: 3, max: 6 });
const TOTAL_LABEL_MAX = 20;

export const systemInstruction = `Show one whole as a single projected slice of layered cake: each layer is one part, stacked from the base up, and its thickness is its share of the whole, so the full slice is the total. Use it for the cost and margin layers that make up one product's price, the components of one budget line, or the parts that add up to one total such as hours, emissions or headcount. ${segmentsInstruction(SEGMENTS)} List the segments from the base layer up: the foundation first, the top-line part last. Every part is at least ${MIN_LAYER_SHARE * 100}% of the whole so its layer stays visible. Give totalLabel, up to ${TOTAL_LABEL_MAX} characters, naming what the whole slice adds up to, such as Retail price or Total budget. ${presentationInstruction("that names the whole and what its layers are")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...segmentsSchema(SEGMENTS),
    totalLabel: { type: "string", minLength: 1, maxLength: TOTAL_LABEL_MAX },
  },
  required: ["segments", "totalLabel"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, palette: DESIGN_STYLE_OPTIONS.palette };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const content = validSegments(input, SEGMENTS);
  const totalLabel = requiredText(input.totalLabel, "totalLabel", { max: TOTAL_LABEL_MAX });
  sharesOf(content.segments.map(({ value }) => value)).forEach((share, index) => {
    if (share < MIN_LAYER_SHARE) {
      throw new TypeError(`segments[${index}] "${content.segments[index].label}" is ${(share * 100).toFixed(1)}% of the whole; every layer must be at least ${MIN_LAYER_SHARE * 100}% to stay visible`);
    }
  });
  return { ...presentationText(input), ...content, totalLabel };
}

export function render(parameters, { measureText, options: chosen, label: localize = englishLabels }) {
  const layout = layoutCakeSlice(parameters, measureText, chosen, localize);
  return { body: React.createElement(CakeSliceBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
