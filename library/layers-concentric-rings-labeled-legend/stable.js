import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, DESIGN_STYLE_OPTIONS, requiredText,

} from "svgdiagram-ai/kit";
import { RingsBody, layoutRings } from "./layers-concentric-rings-labeled-legend.jsx";

export const id = "layers-concentric-rings-labeled-legend";

export const systemInstruction = `Show concentric layers like an onion: three to five layers nested around a core, where each layer wraps the ones inside it, such as the onion or clean architecture model, a sphere of influence or control, a target market from core users outward, a security zone model, or a team from core members out to the wider community. Circle sizes are schematic and do not encode quantities, cumulative set membership or dependency direction.
List the layers from the core outward. For each give a title of one to three words, at most 24 characters, and a specific description of at most 100 characters. Titles appear on the core or ring and descriptions appear in the legend. Use the facts the request gives and your own knowledge to fill in what it leaves out; never invent numbers, percentages, or amounts. ${presentationInstruction("that names the model")}`;

const LIMITS = Object.freeze({ layers: { min: 3, max: 5 }, title: 24, description: 100 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array",
      minItems: LIMITS.layers.min,
      maxItems: LIMITS.layers.max,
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

const OMITTED_OPTIONS = new Set(["cardShape", "alignment", "borderWeight", "shadow", "iconShape", "iconSize", "iconPaint", "iconShell"]);
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))), accent: { type: "color", label: "Accent", optional: true } };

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
  requireList(value.layers, "layers", { ...LIMITS.layers, noun: "layers" });
  return { ...presentationText(value), layers: value.layers.map(validLayer) };
}

export function render({ title, subtext, layers }, { measureText, options }) {
  const layout = layoutRings(layers, measureText, options);
  return {
    body: React.createElement(RingsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
