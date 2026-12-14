import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { FortressMoatBody, layoutFortressMoat } from "./layers-isometric-fortress-moat-rings.jsx";

export const id = "layers-isometric-fortress-moat-rings";

const LIMITS = Object.freeze({ rings: { min: 3, max: 5 }, title: 28, description: 80 });

export const systemInstruction = `Show a protected core and ${LIMITS.rings.min} to ${LIMITS.rings.max} defensive layers around it as an isometric fortress: a solid keep on an island at the center, ringed by nested square walls and water moats, each ring one layer, labeled beside the fortress with a leader. Use for a company's competitive moat (the core advantage and the barriers that protect it), security defense in depth, customer retention layers, or the safeguards around any critical asset.
Give the hub, the protected core, with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters. Give the rings from the innermost (nearest the core) to the outermost, each with a title of 1 to ${LIMITS.title} characters naming the layer and a description of 1 to ${LIMITS.description} characters saying specifically how it protects the core. Walls and moats alternate for the picture only, and equal rings show order only, never strength or size; never invent numbers.
${presentationInstruction("that names what is protected")}`;

const blockProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const blockSchema = { type: "object", additionalProperties: false, properties: blockProperties, required: ["title", "description"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: blockSchema,
    rings: { type: "array", minItems: LIMITS.rings.min, maxItems: LIMITS.rings.max, items: blockSchema },
  },
  required: ["hub", "rings"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validBlock(block, path) {
  requireObject(block, path);
  requireKnownFields(block, path, blockProperties);
  return { title: requiredText(block.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(block.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const hub = validBlock(value.hub, "hub");
  const rings = requireList(value.rings, "rings", { ...LIMITS.rings, noun: "rings" }).map((ring, index) => validBlock(ring, `rings[${index}]`));
  requireDistinctText([hub.title, ...rings.map((ring) => ring.title)], "hub and ring titles");
  return { ...presentationText(value), hub, rings };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFortressMoat(parameters, measureText, options);
  return { body: React.createElement(FortressMoatBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
