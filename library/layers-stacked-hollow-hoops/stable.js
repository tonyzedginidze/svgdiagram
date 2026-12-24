import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { StackedHoopsBody, layoutStackedHoops } from "./layers-stacked-hollow-hoops.jsx";

export const id = "layers-stacked-hollow-hoops";

const LIMITS = Object.freeze({ layers: { min: 3, max: 7 }, title: 28, description: 90 });

export const systemInstruction = `Show ${LIMITS.layers.min} to ${LIMITS.layers.max} layers of one system as equal hollow hoops stacked on one axis from top to bottom, each with a label beside it, alternating left and right, whose leader meets its hoop. Use for a technology stack, the layers of a security or defense-in-depth model, the levels of an operating model, or the tiers of a service from the customer down to its foundations.
Give the layers from top to bottom, each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that layer does or covers. Hoop sizes are equal and carry no value; never invent numbers.
${presentationInstruction("that names the system the layers make up")}`;

const layerProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: { type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max, items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["title", "description"] } },
  },
  required: ["layers"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireKnownFields(layer, path, layerProperties);
  return {
    title: requiredText(layer.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(layer.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.title), "layer titles");
  return { ...presentationText(value), layers };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStackedHoops(parameters, measureText, options, localize);
  return { body: React.createElement(StackedHoopsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
