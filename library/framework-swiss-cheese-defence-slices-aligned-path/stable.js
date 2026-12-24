import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { CheeseBody, layoutCheese } from "./framework-swiss-cheese-defence-slices-aligned-path.jsx";

export const id = "framework-swiss-cheese-defence-slices-aligned-path";

const LIMITS = Object.freeze({ layers: [3, 5], name: 22, description: 60, end: 28 });

export const systemInstruction = `Show the Swiss cheese model: layers of defence as upright slices of cheese with holes, and one arrow from a hazard through the holes that line up in every slice to the loss it causes. It suits explaining how a security breach, a safety incident, an outage, a fraud or a quality escape got past several safeguards, or could. Give threat (1–${LIMITS.end} characters), the hazard that sets out, and loss (1–${LIMITS.end} characters), the harm at the end. Give three to five layers in the order the hazard meets them, each with a distinct name of 1–${LIMITS.name} characters naming the safeguard and, only when the request states one, a description of 1–${LIMITS.description} characters giving the specific weakness that let the hazard through. Omit unknown weaknesses rather than inventing them. When describing a possible incident rather than an actual one, make that hypothetical status visible in the title or subtext. Never invent facts, numbers, dates or named people. ${presentationInstruction("that names the incident or risk")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    threat: { type: "string", minLength: 1, maxLength: LIMITS.end },
    loss: { type: "string", minLength: 1, maxLength: LIMITS.end },
    layers: {
      type: "array",
      minItems: LIMITS.layers[0],
      maxItems: LIMITS.layers[1],
      items: {
        type: "object",
        properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name }, description: { type: "string", minLength: 1, maxLength: LIMITS.description } },
        required: ["name"],
      },
    },
  },
  required: ["threat", "loss", "layers"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.layers, "layers", { min: LIMITS.layers[0], max: LIMITS.layers[1], noun: "layers" });
  const layers = value.layers.map((layer, index) => {
    const field = `layers[${index}]`;
    requireObject(layer, field);
    const description = optionalText(layer.description, `${field}.description`, { max: LIMITS.description });
    return { name: requiredText(layer.name, `${field}.name`, { max: LIMITS.name }), ...(description !== undefined && { description }) };
  });
  requireDistinctText(layers.map((layer) => layer.name), "Layer names");
  return { ...presentationText(value), threat: requiredText(value.threat, "threat", { max: LIMITS.end }), loss: requiredText(value.loss, "loss", { max: LIMITS.end }), layers };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCheese(parameters, measureText, localize);
  return {
    body: React.createElement(CheeseBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
