import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { GlobeDiscsBody, layoutGlobeDiscs } from "./layers-stacked-globe-discs.jsx";

export const id = "layers-stacked-globe-discs";

const LIMITS = Object.freeze({ layers: { min: 3, max: 7 }, title: 24, description: 90 });

export const systemInstruction = `Show ${LIMITS.layers.min} to ${LIMITS.layers.max} layers as solid discs stacked into the outline of a globe, each disc with its icon on its rounded front and a numbered entry with its title and description along an arc beside the stack. Use for layers of a strategy or capability model, components that build up one whole, levels of a framework, or the parts of a complete offering.
Give the layers from top to bottom, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that layer covers, and one icon id: a Tabler icon that fits (such as tabler:database, tabler:bulb, tabler:settings, tabler:chart-line, tabler:target, tabler:users, tabler:hourglass) or the thesvg-color logo of a named product, taking its -light variant when it has one. Disc sizes follow the globe's outline only, never a value; never invent numbers.
${presentationInstruction("that names the whole the layers make up")}`;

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
  const layout = layoutGlobeDiscs(parameters, measureText, options, localize);
  return { body: React.createElement(GlobeDiscsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
