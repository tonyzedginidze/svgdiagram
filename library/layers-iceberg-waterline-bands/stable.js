import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { IcebergBandsBody, layoutIcebergBands } from "./layers-iceberg-waterline-bands.jsx";

export const id = "layers-iceberg-waterline-bands";

const LIMITS = Object.freeze({ layers: { min: 3, max: 6 }, title: 24, description: 80, key: 28 });

export const systemInstruction = `Show one visible part resting on hidden layers as a faceted iceberg: its tip above a waterline and its submerged mass cut into bands, ${LIMITS.layers.min} to ${LIMITS.layers.max} layers in all, each with its icon and a label beside the berg. Use for a symptom over its root causes, a product over the work behind it, behaviour over beliefs and values, or a visible cost over its hidden drivers.
Give aboveLabel and belowLabel, each 1 to ${LIMITS.key} characters, naming in the request's terms what lies above and below the waterline (such as What customers see and What drives it). Give the layers in order: the first is the visible tip, then the hidden ones from just below the surface to the deepest. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what it is, and one icon id: a Tabler icon that fits (such as tabler:eye, tabler:users, tabler:settings, tabler:database, tabler:target, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Band sizes and the berg's shape are schematic; never invent numbers.
${presentationInstruction("that names what the iceberg reveals")}`;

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
    aboveLabel: { type: "string", minLength: 1, maxLength: LIMITS.key },
    belowLabel: { type: "string", minLength: 1, maxLength: LIMITS.key },
    layers: { type: "array", minItems: LIMITS.layers.min, maxItems: LIMITS.layers.max, items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["title", "description", "icon"] } },
  },
  required: ["aboveLabel", "belowLabel", "layers"],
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
  const aboveLabel = requiredText(value.aboveLabel, "aboveLabel", { max: LIMITS.key });
  const belowLabel = requiredText(value.belowLabel, "belowLabel", { max: LIMITS.key });
  requireDistinctText([aboveLabel, belowLabel], "waterline labels");
  const layers = requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" }).map(validLayer);
  requireDistinctText(layers.map((layer) => layer.title), "layer titles");
  return { ...presentationText(value), aboveLabel, belowLabel, layers };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutIcebergBands(parameters, measureText, options, label);
  return { body: React.createElement(IcebergBandsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
