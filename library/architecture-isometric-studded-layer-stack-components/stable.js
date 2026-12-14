import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { StuddedLayerStackBody, layoutStuddedLayerStack } from "./architecture-isometric-studded-layer-stack-components.jsx";

export const id = "architecture-isometric-studded-layer-stack-components";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, components: { min: 1, max: 8 }, label: 24, component: 20 });

export const systemInstruction = `Show ${LIMITS.layers.min} to ${LIMITS.layers.max} layers of a system as equally thick solid slabs stacked from the foundation up, each carrying one stud per named component, with a numbered label beside the stack naming the layer and listing its components. Use for a technology stack, an operating model, a data platform or any layered system whose levels each hold a few named parts.
List the layers from the bottom (foundation) to the top. Each layer has a label of 1 to ${LIMITS.label} characters and ${LIMITS.components.min} to ${LIMITS.components.max} components of 1 to ${LIMITS.component} characters each: the specific named parts that belong to that layer, in reading order. The number of studs is exactly the number of components; slab order and size show only the stacking, never importance, effort or links between components. Never invent numbers.
${presentationInstruction("that names the layered system")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  components: { type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max, items: { type: "string", minLength: 1, maxLength: LIMITS.component } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: { type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max, items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "components"] } },
  },
  required: ["layers"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireKnownFields(layer, path, layerProperties);
  const components = requireList(layer.components, `${path}.components`, { ...LIMITS.components, noun: "components" })
    .map((component, componentIndex) => requiredText(component, `${path}.components[${componentIndex}]`, { max: LIMITS.component }));
  requireDistinctText(components, `${path} components`);
  return { label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }), components };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.label), "layer labels");
  return { ...presentationText(value), layers };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutStuddedLayerStack(parameters, measureText, options);
  return { body: React.createElement(StuddedLayerStackBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
