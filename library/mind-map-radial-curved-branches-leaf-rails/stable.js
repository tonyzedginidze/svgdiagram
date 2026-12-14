import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, MIND_MAP_ICON_INSTRUCTION,
  STABLE_RESPONSE_PROPERTIES, mindMapSchema, presentationInstruction, presentationText,
  requireObject, validMindMap,
} from "svgdiagram-ai/kit";
import { layoutRadialMindMap, RadialMindMapBody } from "./mind-map-radial-curved-branches-leaf-rails.jsx";

export const id = "mind-map-radial-curved-branches-leaf-rails";
const LIMITS = Object.freeze({ branches: [3, 6], points: 3 });

export const systemInstruction = `Map one central topic to three to six unordered branches for research planning, study themes, features or brainstorming. Each icon-marked branch has a directly attached rail of zero to three short subtopics. Give topic in at most 40 characters, each branch label in at most 28, and each point in at most 36. Omit points or supply an empty array when no subtopics are known. Preserve supplied branch order, point order and parent membership, including a point supplied under multiple relevant branches. Radial positions imply neither sequence, rank, quantitative shares nor reporting relationships. Use specific informative subtopics; never invent dates, quantities, evidence or missing details. ${MIND_MAP_ICON_INSTRUCTION} ${presentationInstruction("only when it says more than the topic")}`;

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...mindMapSchema(LIMITS) },
  required: ["topic", "branches"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  iconShape: DESIGN_STYLE_OPTIONS.iconShape,
  iconSize: DESIGN_STYLE_OPTIONS.iconSize,
  iconPaint: DESIGN_STYLE_OPTIONS.iconPaint,
  iconShell: DESIGN_STYLE_OPTIONS.iconShell,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  alignment: DESIGN_STYLE_OPTIONS.alignment,
  finish: DESIGN_STYLE_OPTIONS.finish,
  ...TIMELINE_STYLE_OPTIONS,
  markerKind: { ...TIMELINE_STYLE_OPTIONS.markerKind, label: "Subtopic markers" },
  markerSize: { ...TIMELINE_STYLE_OPTIONS.markerSize, label: "Subtopic marker size" },
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  return { ...presentationText(value), ...validMindMap(value, LIMITS) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRadialMindMap(parameters, measureText, options);
  return {
    body: React.createElement(RadialMindMapBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
