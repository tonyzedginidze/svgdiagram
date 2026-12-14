import React from "react";
import {
  DESIGN_STYLE_OPTIONS, MIND_MAP_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, mindMapSchema, presentationInstruction,
  presentationText, requireKnownFields, requireObject, validMindMap,
} from "svgdiagram-ai/kit";
import { TaperedMindMapBody, layoutTaperedMindMap } from "./mind-map-tapered-branches-words-on-lines-twig-subitems.jsx";

export const id = "mind-map-tapered-branches-words-on-lines-twig-subitems";
const LIMITS = Object.freeze({ branches: [3, 6], points: 4 });

export const systemInstruction = `Show one central topic broken into three to six unordered branches, drawn as tapered strokes growing out of the topic with each branch's words riding on its own line, and each branch splitting into zero to four thinner twigs that carry short sub-items. Use for brainstorming a launch, study notes on a subject, planning an event, or the themes of a plan, never sequence, timing, quantitative shares or reporting relationships. Preserve supplied relationships and facts; do not invent quantities, dates or missing details. Give the topic in at most 40 characters, branch labels in at most 28 and each sub-item in at most 36. Omit points or supply an empty array when a branch needs no sub-items. ${MIND_MAP_ICON_INSTRUCTION} ${presentationInstruction("only when it says more than the topic")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...mindMapSchema(LIMITS) },
  required: ["topic", "branches"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([key]) => key !== "alignment")),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  if (Array.isArray(value.branches)) value.branches.forEach((branch, index) => requireKnownFields(branch, `branches[${index}]`, responseSchema.properties.branches.items.properties));
  return { ...presentationText(value), ...validMindMap(value, LIMITS) };
}

export function render({ title, subtext, topic, branches }, { measureText, options }) {
  const layout = layoutTaperedMindMap({ topic, branches }, measureText, options);
  return {
    body: React.createElement(TaperedMindMapBody, { branches, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
