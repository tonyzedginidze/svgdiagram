import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  SWOT_PARTS,
  validateSwot,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./swot-notched-fields-shared-hexagon.jsx";

export const id = "swot-notched-fields-shared-hexagon";

const properties = {
  strengths: {
    type: "object",
    additionalProperties: false,
    properties: {
      label: {
        type: "string",
        minLength: 1,
        maxLength: 20,
      },
      points: {
        type: "array",
        minItems: 2,
        maxItems: 6,
        items: {
          type: "string",
          minLength: 1,
          maxLength: 42,
        },
      },
    },
    required: ["points"],
  },
  weaknesses: {
    type: "object",
    additionalProperties: false,
    properties: {
      label: {
        type: "string",
        minLength: 1,
        maxLength: 20,
      },
      points: {
        type: "array",
        minItems: 2,
        maxItems: 6,
        items: {
          type: "string",
          minLength: 1,
          maxLength: 42,
        },
      },
    },
    required: ["points"],
  },
  opportunities: {
    type: "object",
    additionalProperties: false,
    properties: {
      label: {
        type: "string",
        minLength: 1,
        maxLength: 20,
      },
      points: {
        type: "array",
        minItems: 2,
        maxItems: 6,
        items: {
          type: "string",
          minLength: 1,
          maxLength: 42,
        },
      },
    },
    required: ["points"],
  },
  threats: {
    type: "object",
    additionalProperties: false,
    properties: {
      label: {
        type: "string",
        minLength: 1,
        maxLength: 20,
      },
      points: {
        type: "array",
        minItems: 2,
        maxItems: 6,
        items: {
          type: "string",
          minLength: 1,
          maxLength: 42,
        },
      },
    },
    required: ["points"],
  },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["strengths", "weaknesses", "opportunities", "threats"],
};
export const systemInstruction =
  "Show a SWOT analysis with internal strengths/weaknesses above external opportunities/threats. Give 2\u20136 specific points of 1\u201342 characters in each part, preserving order. Optional translated labels are 1\u201320 characters, distinct and present for all four parts or none. Never invent quantities, dates or completed findings. Preserve each fixed classification; this is not an arbitrary four-item list." +
  " " +
  presentationInstruction("that names the subject");
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Composition accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  for (const part of SWOT_PARTS)
    requireKnownFields(
      value[part.key],
      part.key,
      properties[part.key].properties,
    );
  return {
    ...presentationText(value),
    ...validateSwot(value, { pointMax: 42 }),
  };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDiagram(parameters, measureText, options, localize);
  return {
    body: React.createElement(DiagramBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
