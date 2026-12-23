import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ShieldBandsBody, layoutShieldBands } from "./layers-shield-horizontal-bands.jsx";

export const id = "layers-shield-horizontal-bands";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show layered protection as a heater shield whose field is cut into ${LIMITS.layers.min} to ${LIMITS.layers.max} horizontal bands, one layer each, with its icon in the band and a label beside the shield. Use for defense in depth, risk controls, safeguards around a brand, a product or a process, or the protections a policy gives.
Give the layers in order from the top of the shield to its point. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what it protects or how, and one icon id: a Tabler icon that fits (such as tabler:shield-check, tabler:lock, tabler:fingerprint, tabler:eye, tabler:file-certificate, tabler:users) or the thesvg-color logo of a named product, taking its -light variant when it has one. Band sizes and the shield's shape are schematic; never invent numbers.
${presentationInstruction("that names what the shield protects")}`;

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

export function render(parameters, { measureText, options, label }) {
  const layout = layoutShieldBands(parameters, measureText, options, label);
  return { body: React.createElement(ShieldBandsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
