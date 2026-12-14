import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { InterwovenLoopsBody, layoutInterwovenLoops } from "./framework-interwoven-loop-pinwheel.jsx";

export const id = "framework-interwoven-loop-pinwheel";

const LIMITS = Object.freeze({ nodes: { min: 3, max: 6 }, center: 32, title: 24, description: 64 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const nodeFields = { title: text(LIMITS.title), description: text(LIMITS.description), icon: text(64) };

export const systemInstruction = `Show ${LIMITS.nodes.min} to ${LIMITS.nodes.max} interdependent parts as band loops woven around one shared goal: each loop is linked with its two neighbours, passing over one and under the other, and the goal sits in the central opening. Use for the pillars of an operating model, the functions of a product team, the partners of a program or the habits behind a personal goal. Give center of 1 to ${LIMITS.center} characters naming the shared goal. Give nodes in the supplied order, read clockwise from the top left with no rank or sequence implied; each has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the part contributes to the goal, and one icon id. The weave shows mutual dependence between neighbours only; it never shows flow, causation, measured strength or overlap. Never invent numbers, names or results. Icons: a Tabler icon that fits (such as tabler:users, tabler:settings, tabler:chart-line, tabler:heart-handshake), or the thesvg-color logo for a named product, company or technology, taking its -light variant when it has one. ${presentationInstruction("that names the shared goal")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(LIMITS.center),
    nodes: { type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max, items: { type: "object", additionalProperties: false, properties: nodeFields, required: Object.keys(nodeFields) } },
  },
  required: ["center", "nodes"],
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = requireList(value.nodes, "nodes", LIMITS.nodes).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeFields);
    return {
      title: requiredText(node.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(node.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(node.icon, `${field}.icon`),
    };
  });
  requireDistinctText(nodes.map((node) => node.title), "Part titles");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: LIMITS.center }), nodes };
}

export const options = {
  ...Object.fromEntries(["typography", "iconShape", "iconSize", "iconPaint", "iconShell", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function render(parameters, { measureText, options }) {
  const layout = layoutInterwovenLoops(parameters, measureText, options);
  return { body: React.createElement(InterwovenLoopsBody, { layout, icons: parameters.nodes.map((node) => node.icon) }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
