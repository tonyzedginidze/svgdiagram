import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { Body, layout } from "./layers-stacked-venn-rings.jsx";

export const id = "layers-stacked-venn-rings";

const LIMITS = Object.freeze({
  layers: Object.freeze({ min: 4, max: 6 }),
  title: 20,
  description: 96,
});

const layerProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const properties = {
  layers: {
    type: "array",
    minItems: LIMITS.layers.min,
    maxItems: LIMITS.layers.max,
    items: {
      type: "object",
      additionalProperties: false,
      properties: layerProperties,
      required: Object.keys(layerProperties),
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

export const systemInstruction = `Show four to six nested containment scopes as bottom-tangent stacked concentric circles ordered from outermost scope to innermost core, paired with bilateral numbered callout cards linked by leaders. Provide ${LIMITS.layers.min} to ${LIMITS.layers.max} ordered entries in layers (outermost first, innermost core last), each with concise title up to ${LIMITS.title} characters and informative description up to ${LIMITS.description} characters. Circle areas are schematic equal-step rings and do not encode quantitative shares or sizes. Never invent metrics, dates, or evidence not in the request; preserve supplied order and wording. Identify illustrative or hypothetical examples in subtext. ${presentationInstruction("that names the nested containment layers")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.layers, "layers", {
    min: LIMITS.layers.min,
    max: LIMITS.layers.max,
    noun: "nested layers",
  });
  const layers = value.layers.map((item, index) => {
    const field = `layers[${index}]`;
    requireKnownFields(item, field, layerProperties);
    return {
      title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  return {
    ...presentationText(value),
    layers,
  };
}

export function render(parameters, { measureText, options: renderOptions, label }) {
  const measured = layout(parameters, measureText, renderOptions, label);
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
