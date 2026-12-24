import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TrafficConeBody, layoutTrafficCone } from "./layers-traffic-cone-bands.jsx";

export const id = "layers-traffic-cone-bands";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Extract ${LIMITS.layers.min} to ${LIMITS.layers.max} ordered safeguards, layers, priority tiers, or checkpoints. The source sequence determines positions. If the request lists them from top to bottom, copy the first supplied tier to layers[0], the second to layers[1], and continue in that order. Each layer has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters explaining specifically what that layer covers, and one icon id: a Tabler icon that fits (such as tabler:bell-ringing, tabler:shield-check, tabler:alert-triangle, tabler:route, tabler:refresh, tabler:activity) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent numerical values, percentages, or dates.
${presentationInstruction("that names the layered system, checklist, or safeguards")}`;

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
    layers: {
      type: "array",
      minItems: LIMITS.layers.min,
      maxItems: LIMITS.layers.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: layerProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["layers"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLayer(layer, index) {
  const path = `layers[${index}]`;
  requireObject(layer, path);
  requireKnownFields(layer, path, layerProperties);
  return {
    title: requiredText(layer.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(layer.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(layer.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.title), "layer titles");
  return { ...presentationText(value), layers };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTrafficCone(parameters, measureText, options, localize);
  return { body: React.createElement(TrafficConeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
