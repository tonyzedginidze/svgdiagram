import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  NODE_ICON_INSTRUCTION,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { Body, layout } from "./framework-hexagonal-interlock-triad.jsx";

export const id = "framework-hexagonal-interlock-triad";

const LIMITS = Object.freeze({
  blocks: 3,
  title: 24,
  description: 108,
});

const blockProperties = {
  icon: { type: "string", minLength: 1 },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const properties = {
  blocks: {
    type: "array",
    minItems: LIMITS.blocks,
    maxItems: LIMITS.blocks,
    items: {
      type: "object",
      additionalProperties: false,
      properties: blockProperties,
      required: Object.keys(blockProperties),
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

export const systemInstruction = `Show three interlocking pillars or options as three 120-degree symmetric hexagonal C-blocks with sculpted 3D inner walls and curved leader-linked callout cards. Provide exactly three entries in blocks (placed top, bottom-right, and bottom-left), each with icon, concise title up to ${LIMITS.title} characters, and informative description up to ${LIMITS.description} characters. All three blocks carry equal schematic weight and do not encode sequence, rank, or set-intersection membership. Never invent metrics, dates, or evidence not in the request; preserve supplied order and wording. Identify illustrative or hypothetical examples in subtext. ${NODE_ICON_INSTRUCTION} ${presentationInstruction("that names the three-pillar framework")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.blocks, "blocks", {
    min: LIMITS.blocks,
    max: LIMITS.blocks,
    noun: "interlocking framework blocks",
  });
  const blocks = value.blocks.map((item, index) => {
    const field = `blocks[${index}]`;
    requireKnownFields(item, field, blockProperties);
    return {
      icon: requiredIcon(item.icon, `${field}.icon`),
      title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  return {
    ...presentationText(value),
    blocks,
  };
}

export function render(parameters, { measureText, options: renderOptions }) {
  const measured = layout(parameters, measureText, renderOptions);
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
