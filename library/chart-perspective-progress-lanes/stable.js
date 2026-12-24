import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PerspectiveLanesBody, layoutPerspectiveLanes } from "./chart-perspective-progress-lanes.jsx";

export const id = "chart-perspective-progress-lanes";

const TRACK_FIELDS = {
  name: { type: "string", minLength: 1, maxLength: 18 },
  description: { type: "string", minLength: 1, maxLength: 68 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  progress: {
    type: "number",
    minimum: 0,
    maximum: 100,
    description: "Supplied completion percentage on the 0 to 100 scale (for example, 75 means 75%).",
  },
};

export const systemInstruction = `Show four to six parallel workstreams or initiatives progressing toward one shared goal as 1-point perspective lanes converging on a 100% horizon finish line.
Give goal (1 to 32 characters) naming the shared finish-line objective. Give four to six tracks, each with name (1 to 18 characters), a concise description (1 to 68 characters), a fitting Tabler icon (such as tabler:search, tabler:bulb, tabler:tool, tabler:settings, tabler:chart-bar, tabler:trophy) or a thesvg-color logo for a named product or company, and progress as a supplied number from 0 to 100 (where 75 means 75%). Preserve supplied percentages exactly and never invent numbers. ${presentationInstruction("that names the progress overview")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: 32 },
    tracks: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: TRACK_FIELDS,
        required: ["name", "description", "icon", "progress"],
      },
    },
  },
  required: ["goal", "tracks"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

function validTrack(track, index) {
  const field = `tracks[${index}]`;
  requireKnownFields(track, field, TRACK_FIELDS);
  return {
    name: requiredText(track.name, `${field}.name`, { max: 18 }),
    description: requiredText(track.description, `${field}.description`, { max: 68 }),
    icon: requiredIcon(track.icon, `${field}.icon`),
    progress: requiredNumber(track.progress, `${field}.progress`, { min: 0, max: 100 }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const goal = requiredText(value.goal, "goal", { max: 32 });
  const list = requireList(value.tracks, "tracks", { min: 4, max: 6, noun: "tracks" });
  return { ...presentationText(value), goal, tracks: list.map(validTrack) };
}

export function render({ title, subtext, goal, tracks }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutPerspectiveLanes({ goal, tracks }, measureText, renderOptions, localize);
  return {
    body: React.createElement(PerspectiveLanesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
