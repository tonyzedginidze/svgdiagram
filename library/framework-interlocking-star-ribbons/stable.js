import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { InterlockingStarBody, layoutInterlockingStar } from "./framework-interlocking-star-ribbons.jsx";

export const id = "framework-interlocking-star-ribbons";

const LIMITS = Object.freeze({ center: 32, title: 24, description: 64, minPillars: 6, maxPillars: 7 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const pillarFields = { title: text(LIMITS.title), description: text(LIMITS.description) };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(LIMITS.center),
    pillars: {
      type: "array",
      minItems: LIMITS.minPillars,
      maxItems: LIMITS.maxPillars,
      items: { type: "object", additionalProperties: false, properties: pillarFields, required: Object.keys(pillarFields) },
    },
  },
  required: ["center", "pillars"],
};

export const systemInstruction =
  `Show ${LIMITS.minPillars} to ${LIMITS.maxPillars} mutually reinforcing pillars around one shared aim as an interlocking star: each pillar is one ribbon arm that passes over one neighbour and under the other, with a note per arm in two side columns. ` +
  "Useful for strategy pillars, operating principles, brand values, safety commitments or programme workstreams. " +
  `center names the shared aim, up to ${LIMITS.center} characters. pillars holds ${LIMITS.minPillars} to ${LIMITS.maxPillars} distinct titles up to ${LIMITS.title} characters, each with a specific description up to ${LIMITS.description} characters saying what that pillar does. ` +
  "Arms go clockwise from the top in the supplied order; position and the over-under weave imply no rank, sequence, size or dependency between particular pillars. Do not invent pillars to fill the star. " +
  presentationInstruction("that names the strategy or set of pillars");

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.minPillars, max: LIMITS.maxPillars }).map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireKnownFields(pillar, field, pillarFields);
    return {
      title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(pillars.map((pillar) => pillar.title), "Pillar titles");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: LIMITS.center }), pillars };
}

export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function render(parameters, { measureText, options }) {
  const layout = layoutInterlockingStar(parameters, measureText, options);
  return { body: React.createElement(InterlockingStarBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
