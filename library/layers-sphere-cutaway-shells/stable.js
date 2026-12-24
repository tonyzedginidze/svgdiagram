import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { CutawaySphereBody, layoutCutawaySphere } from "./layers-sphere-cutaway-shells.jsx";

export const id = "layers-sphere-cutaway-shells";

const LIMITS = Object.freeze({ layers: [3, 6], title: 28, description: 70 });

export const systemInstruction = `Show nested layers as a ball with a piece cut out, so every layer appears as a shell around the core: what sits at the centre, what wraps it, and what only the outside touches. It suits a product's core benefit out to its augmented offer, a brand from purpose to expression, security in depth, a platform from kernel to ecosystem, or a culture from values to visible behaviour. Give ${LIMITS.layers[0]} to ${LIMITS.layers[1]} layers in order from the innermost core to the outermost skin. Each layer has a distinct title of 1–${LIMITS.title} characters and a description of 1–${LIMITS.description} characters that says specifically what that layer holds, using the request's facts and your own knowledge. Shell thickness is equal by rule and carries no quantity, so never put sizes, shares or amounts in the layers. ${presentationInstruction("that names the layered subject")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array",
      minItems: LIMITS.layers[0],
      maxItems: LIMITS.layers[1],
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["title", "description"],
      },
    },
  },
  required: ["layers"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validLayer(layer, index) {
  const field = `layers[${index}]`;
  requireObject(layer, field);
  return {
    title: requiredText(layer.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(layer.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.layers, "layers", { min: LIMITS.layers[0], max: LIMITS.layers[1], noun: "layers" });
  const layers = value.layers.map(validLayer);
  requireDistinctText(layers.map((layer) => layer.title), "Layer titles");
  return { ...presentationText(value), layers };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCutawaySphere(parameters, measureText, localize);
  return {
    body: React.createElement(CutawaySphereBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
