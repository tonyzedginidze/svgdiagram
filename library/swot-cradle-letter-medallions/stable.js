import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  SWOT_LABEL_MAX,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  swotSchema,
  validateSwot,
} from "svgdiagram-ai/kit";
import { SwotCradleBody, layoutSwotCradle } from "./swot-cradle-letter-medallions.jsx";

export const id = "swot-cradle-letter-medallions";

const LIMITS = Object.freeze({
  pointMax: 68,
  pointCount: Object.freeze({ min: 2, max: 5 }),
});

const swotFields = swotSchema(LIMITS);

export const systemInstruction =
  "Show a four-part SWOT analysis (strengths, weaknesses, opportunities, threats) as four concave-notched quadrants " +
  "cradling a central SWOT medallion, with outer corner letter badges, category icons, and neutral bulleted points. " +
  `Give strengths, weaknesses, opportunities, and threats, each with ${LIMITS.pointCount.min}–${LIMITS.pointCount.max} ` +
  `specific, concise points (1–${LIMITS.pointMax} characters each). ` +
  `Optionally translate the four quadrant headings with label (1–${SWOT_LABEL_MAX} characters) for all four parts or none, ` +
  "preserving each quadrant's fixed SWOT role and position. Never invent metrics, dates, or unsupported claims. " +
  presentationInstruction("that names the company, product, or initiative analyzed");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...swotFields,
  },
  required: ["strengths", "weaknesses", "opportunities", "threats"],
};

export const options = {
  accent: { type: "color", label: "Opportunities accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const parts = validateSwot(value, LIMITS);
  return { ...presentationText(value), ...parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSwotCradle(parameters, measureText, localize);
  return {
    body: React.createElement(SwotCradleBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
