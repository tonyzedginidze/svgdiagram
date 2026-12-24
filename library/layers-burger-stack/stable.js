import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BurgerStackBody, layoutBurgerStack } from "./layers-burger-stack.jsx";

export const id = "layers-burger-stack";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Extract ${LIMITS.layers.min} to ${LIMITS.layers.max} layers that make up an offering, bundle, stack, launch, or service. Create exactly one record per supplied layer, copy its supplied name, and preserve the supplied top-to-bottom order. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that layer contributes, and one icon id: a Tabler icon that fits (such as tabler:users, tabler:chart-bar, tabler:database, tabler:server, tabler:shield-lock, tabler:bulb) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent additional layers or numerical values.
${presentationInstruction("that names the whole the layers make")}`;

const layerProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: { type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max, items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["title", "description", "icon"] } },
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
    icon: requiredIcon(layer.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.title), "layer titles");
  return { ...presentationText(value), layers };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBurgerStack(parameters, measureText, options, localize);
  return { body: React.createElement(BurgerStackBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
