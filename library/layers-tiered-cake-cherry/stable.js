import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TieredCakeBody, layoutTieredCake } from "./layers-tiered-cake-cherry.jsx";

export const id = "layers-tiered-cake-cherry";

const LIMITS = Object.freeze({ layers: { min: 4, max: 7 }, title: 24, description: 90 });

export const systemInstruction = `Show a finishing differentiator resting on its foundations as a tiered cake on a stand: ${LIMITS.layers.min - 1} to ${LIMITS.layers.max - 1} round tiers tapering upward with a cherry on top, each tier and the cherry leading out to its icon, title and description. Use for what sets a product, service, offer, team or plan apart, built on the basics that make it possible.
Give ${LIMITS.layers.min} to ${LIMITS.layers.max} layers from the top down: the first is the cherry on the cake, the finishing touch that sets the whole apart; the rest are the tiers from the top tier down to the foundation at the bottom. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that layer contributes, and one icon id: a Tabler icon that fits (such as tabler:sparkles, tabler:shield-lock, tabler:server, tabler:chart-bar, tabler:users, tabler:bulb) or the thesvg-color logo of a named product, taking its -light variant when it has one. Tier widths follow the cake's taper only, never a value; never invent numbers.
${presentationInstruction("that names what the finishing touch completes")}`;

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
  const layout = layoutTieredCake(parameters, measureText, options, localize);
  return { body: React.createElement(TieredCakeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
