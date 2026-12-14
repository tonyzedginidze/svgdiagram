import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  LINE_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { ChevronSlabStackBody, layoutChevronSlabStack } from "./layers-chevron-slab-stack.jsx";

export const id = "layers-chevron-slab-stack";

export const LIMITS = Object.freeze({
  layers: Object.freeze({ min: 3, max: 6 }),
  title: 28,
  label: 18,
  value: 16,
  description: 96,
});

export const systemInstruction =
  `Show ${LIMITS.layers.min} to ${LIMITS.layers.max} stacked layers as vertically aligned 3D chevron-front architectural slabs seen from slightly below, with a mid-lit left front face, a brighter right front face meeting at a central vertical spine, and a deep shaded diamond underside visible between tiers. ` +
  "Use for technology stacks, layered security models, operating models, platform architectures, or capability tiers from top to foundation. " +
  `Give ${LIMITS.layers.min} to ${LIMITS.layers.max} layers in top-to-bottom order. ` +
  `Each layer has a unique title (1 to ${LIMITS.title} characters) shown in the alternating left and right callout columns, a short label (1 to ${LIMITS.label} characters) slanted along the slab face, an optional short value (1 to ${LIMITS.value} characters) slanted along the brighter right front face for a supplied metric or qualifier, and an optional concise description (1 to ${LIMITS.description} characters) under the callout title. ` +
  "Provide value for every layer or omit it from all of them; provide description for every layer or omit it from all of them. " +
  "Slab thickness and spacing are schematic and carry no quantitative scale; never invent numbers, amounts, percentages, or dates that were not supplied. " +
  presentationInstruction("that names the layered system");

const layerProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "string", minLength: 1, maxLength: LIMITS.value },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array",
      minItems: LIMITS.layers.min,
      maxItems: LIMITS.layers.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: layerProperties,
        required: ["title", "label"],
      },
    },
  },
  required: ["layers"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Slabs", optional: true },
  lineStyle: LINE_STYLE_OPTIONS.lineStyle,
  lineWeight: LINE_STYLE_OPTIONS.lineWeight,
};

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireObject(layer, path);
  requireKnownFields(layer, path, layerProperties);
  const value = optionalText(layer.value, `${path}.value`, { max: LIMITS.value });
  const description = optionalText(layer.description, `${path}.description`, { max: LIMITS.description });
  return {
    title: requiredText(layer.title, `${path}.title`, { max: LIMITS.title }),
    label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }),
    ...(value !== undefined && { value }),
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.title), "layer titles");
  requireAllOrNone(layers, "value", "Provide value for every layer, or omit it from all of them");
  requireAllOrNone(layers, "description", "Provide description for every layer, or omit it from all of them");
  return { ...presentationText(value), layers };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutChevronSlabStack(parameters, measureText, options);
  return {
    body: React.createElement(ChevronSlabStackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
