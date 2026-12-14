import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { SlabStackBody, layoutSlabStack } from "./layers-solid-slab-stack-owned-top-faces.jsx";

export const id = "layers-solid-slab-stack-owned-top-faces";

const LIMITS = Object.freeze({ layers: { min: 3, max: 5 }, components: { min: 0, max: 4 }, label: 22, component: 18 });

export const systemInstruction =
  "Show a stack of three to five layers as solid slabs, listed from the top layer down to the foundation, for a technology stack, an operating model or a layered security or service model. " +
  `Each layer has a label up to ${LIMITS.label} characters and zero to four components up to ${LIMITS.component} characters each: the named parts that belong to that layer, in reading order. ` +
  "Every layer supports the one above it; components are membership only, so never imply links between individual components, quantities or importance. Do not invent numbers. " +
  presentationInstruction("that names the layered system");

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  components: {
    type: "array",
    minItems: LIMITS.components.min,
    maxItems: LIMITS.components.max,
    items: { type: "string", minLength: 1, maxLength: LIMITS.component },
  },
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
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "components"] },
    },
  },
  required: ["layers"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map((layer, index) => {
    const path = `layers[${index}]`;
    requireKnownFields(layer, path, layerProperties);
    const components = requireList(layer.components, `${path}.components`, { ...LIMITS.components, noun: "components" }).map(
      (component, componentIndex) => requiredText(component, `${path}.components[${componentIndex}]`, { max: LIMITS.component }),
    );
    requireDistinctText(components, `${path} components`);
    return { label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }), components };
  });
  requireDistinctText(layers.map((layer) => layer.label), "layer labels");
  return { ...presentationText(value), layers };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSlabStack(parameters, measureText, options);
  return {
    body: React.createElement(SlabStackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
