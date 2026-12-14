import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, MIND_MAP_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES,
  mindMapSchema, presentationInstruction, presentationText, requireObject, validMindMap,
} from "svgdiagram-ai/kit";
import { TwoSidedMindMapBody, layoutTwoSidedMindMap } from "./mind-map-two-sided-curved-links-marked-subitems.jsx";

export const id = "mind-map-two-sided-curved-links-marked-subitems";
const LIMITS = Object.freeze({ branches: [2, 8], points: 5 });

export const systemInstruction = `Show one central topic broken into two to eight unordered branches, each with an icon, a short label and zero to five short sub-items. Branches spread on both sides; sub-items extend outward from their own branch. Use for brainstorming, study topics, features or themes, never sequence, timing, quantitative shares or reporting relationships. Preserve supplied relationships and facts; do not invent quantities, dates or missing details. Give the topic in at most 40 characters, branch labels in at most 28 and each sub-item in at most 36. Omit points or supply an empty array when a branch needs no sub-items. ${MIND_MAP_ICON_INSTRUCTION} ${presentationInstruction("only when it says more than the topic")}`;

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...mindMapSchema(LIMITS) },
  required: ["topic", "branches"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...TIMELINE_STYLE_OPTIONS,
  markerKind: { ...TIMELINE_STYLE_OPTIONS.markerKind, label: "Sub-item markers" },
  markerSize: { ...TIMELINE_STYLE_OPTIONS.markerSize, label: "Sub-item marker size" },
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  return { ...presentationText(value), ...validMindMap(value, LIMITS) };
}

export function render({ title, subtext, topic, branches }, { measureText, options }) {
  const layout = layoutTwoSidedMindMap({ topic, branches }, measureText, options);
  return {
    body: React.createElement(TwoSidedMindMapBody, { branches, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
