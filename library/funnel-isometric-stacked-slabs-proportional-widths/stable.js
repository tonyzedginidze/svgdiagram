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
import { SlabFunnelBody, layoutSlabFunnel } from "./funnel-isometric-stacked-slabs-proportional-widths.jsx";

export const id = "funnel-isometric-stacked-slabs-proportional-widths";

// The last stage keeps at least 1 / minShareDivisor of the first, so the narrowest slab still holds its stage at scale.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, minShareDivisor: 5 });

export const systemInstruction =
  "Show a conversion funnel of three to six stages as solid slabs whose widths are exactly proportional to each stage's supplied whole count, for sales pipelines, sign-up or checkout journeys, hiring pipelines or campaign reach. " +
  `Give each stage a title of 1–${LIMITS.title} characters and its supplied count as a whole number of one or more, in funnel order. ` +
  `Counts never increase from one stage to the next, and the last count is at least a fifth of the first. ` +
  "Conversion from the previous stage and each stage's share of the first are calculated by the drawing; never supply, invent or round counts. " +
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
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count"] },
    },
  },
  required: ["stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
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
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSlabFunnel(stages, measureText, options, localize);
  return {
    body: React.createElement(SlabFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
