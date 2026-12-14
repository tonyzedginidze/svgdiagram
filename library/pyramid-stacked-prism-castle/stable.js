import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { StackedPrismCastleBody, layoutStackedPrismCastle } from "./pyramid-stacked-prism-castle.jsx";

export const id = "pyramid-stacked-prism-castle";

const BLOCK_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show three (2-tier) or six (3-tier) modular building blocks arranged as a stacked 3D triangular prism pyramid with open triangular voids between rows.
Supply either 3 or 6 blocks ordered from the top apex (block 1) downward through the middle tier (blocks 2–3) to the foundational base tier (blocks 4–6).
Give each block a concise title (1 to 26 characters), a short description (1 to 68 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the pyramid")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    blocks: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: BLOCK_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["blocks"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

function validBlock(block, index) {
  const field = `blocks[${index}]`;
  requireKnownFields(block, field, BLOCK_FIELDS);
  return {
    title: requiredText(block.title, `${field}.title`, { max: 26 }),
    description: requiredText(block.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(block.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const blocks = requireList(value.blocks, "blocks", { min: 3, max: 6, noun: "blocks" }).map(validBlock);
  if (blocks.length !== 3 && blocks.length !== 6) {
    throw new TypeError(`blocks must contain 3 (2-tier) or 6 (3-tier) entries for a triangular prism pyramid, got ${blocks.length}`);
  }
  return { ...presentationText(value), blocks };
}

export function render({ title, subtext, blocks }, { measureText, options: renderOptions }) {
  const layout = layoutStackedPrismCastle(blocks, measureText, renderOptions);
  return {
    body: React.createElement(StackedPrismCastleBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
