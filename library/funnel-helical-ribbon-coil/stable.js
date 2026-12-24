import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { CoilFunnelBody, layoutCoilFunnel } from "./funnel-helical-ribbon-coil.jsx";

export const id = "funnel-helical-ribbon-coil";

// The last stage keeps at least 1 / minShareDivisor of the first, so the narrowest turn still holds its count at scale.
const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, title: 24, unit: 16, minShareDivisor: 5 });

export const systemInstruction =
  "Show a conversion funnel of four to seven stages as one ribbon coiling down a vertical axis, one turn per stage, each turn's front band exactly as wide as its stage's supplied whole count on one shared scale; for sales pipelines, sign-up or checkout journeys, hiring pipelines or campaign reach. " +
  `Give unit, up to ${LIMITS.unit} characters, naming what every count counts, then the stages in funnel order, each with a title of 1–${LIMITS.title} characters and its supplied count as a whole number of one or more. ` +
  "Counts never increase from one stage to the next, and the last count is at least a fifth of the first. " +
  "Conversion from the previous stage is calculated by the drawing; never supply, invent or round counts. " +
  presentationInstruction("that names the funnel");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  count: { type: "integer", minimum: 1 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count"] },
    },
  },
  required: ["unit", "stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Funnel", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
      count: requiredNumber(stage.count, `${field}.count`, { min: 1, integer: true }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  stages.slice(1).forEach((stage, index) => {
    if (stage.count > stages[index].count) throw new TypeError(`stages[${index + 1}].count must not exceed the previous stage's count`);
  });
  if (BigInt(stages.at(-1).count) * BigInt(LIMITS.minShareDivisor) < BigInt(stages[0].count)) {
    throw new TypeError(`The last stage's count must be at least 1/${LIMITS.minShareDivisor} of the first stage's count`);
  }
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCoilFunnel(parameters, measureText, options, localize);
  return {
    body: React.createElement(CoilFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
