import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { BMC_BLOCK_IDS, Body, layout } from "./framework-business-model-canvas.jsx";

export const id = "framework-business-model-canvas";

const LIMITS = Object.freeze({
  title: 28,
  point: 56,
  maxPoints: 5,
});

const blockProperties = {
  block: { type: "string", enum: BMC_BLOCK_IDS },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  points: {
    type: "array",
    minItems: 0,
    maxItems: LIMITS.maxPoints,
    items: { type: "string", minLength: 1, maxLength: LIMITS.point },
  },
};

const properties = {
  blocks: {
    type: "array",
    minItems: BMC_BLOCK_IDS.length,
    maxItems: BMC_BLOCK_IDS.length,
    items: {
      type: "object",
      additionalProperties: false,
      properties: blockProperties,
      required: ["block", "points"],
    },
  },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  colors: { ...DESIGN_STYLE_OPTIONS.colors, default: "palette" },
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

export const systemInstruction = `Map a business model into Alexander Osterwalder's nine fixed Business Model Canvas blocks: ${BMC_BLOCK_IDS.join(", ")}. Supply all nine blocks exactly once in blocks; each block carries its exact block id and points (0 to ${LIMITS.maxPoints} concise items, each up to ${LIMITS.point} characters). Leave points empty for any block not established by the request instead of inventing filler. Optional title (up to ${LIMITS.title} characters) translates block headings for non-English requests and must be supplied for all nine blocks or for none, with distinct headings. Preserve supplied facts and never invent numbers, commitments, or evidence. Identify illustrative or hypothetical models in subtext. ${presentationInstruction("that names the business model")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.blocks, "blocks", {
    min: BMC_BLOCK_IDS.length,
    max: BMC_BLOCK_IDS.length,
    noun: "Business Model Canvas blocks",
  });

  const seen = new Set();
  const blocks = value.blocks.map((item, index) => {
    const field = `blocks[${index}]`;
    requireKnownFields(item, field, blockProperties);
    const block = requireChoice(item.block, `${field}.block`, BMC_BLOCK_IDS);
    if (seen.has(block)) throw new TypeError(`Duplicate Business Model Canvas block: ${block}`);
    seen.add(block);
    const title = optionalText(item.title, `${field}.title`, { max: LIMITS.title });
    requireList(item.points, `${field}.points`, {
      min: 0,
      max: LIMITS.maxPoints,
      noun: `${block} points`,
    });
    const points = item.points.map((point, pointIndex) =>
      requiredText(point, `${field}.points[${pointIndex}]`, { max: LIMITS.point }),
    );
    return {
      block,
      ...(title !== undefined ? { title } : {}),
      points,
    };
  });

  requireAllOrNone(blocks, "title", "blocks[].title must be supplied for every block or for none");
  if (blocks.every((entry) => entry.title !== undefined)) {
    requireDistinctText(
      blocks.map((entry) => entry.title),
      "blocks[].title",
    );
  }

  return {
    ...presentationText(value),
    blocks,
  };
}

export function render(parameters, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const measured = layout(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(Body, { layout: measured, options: renderOptions }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}

export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
