import React from "react";
import {
  DESIGN_STYLE_OPTIONS, TIMELINE_STYLE_OPTIONS, GRID_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { YearGridBody, layoutYearGrid } from "./timeline-history-large-years-grid.jsx";

export const id = "timeline-history-large-years-grid";

export const systemInstruction = `Show three to eight historical milestones in chronological reading order, with a large year or short period label above each event. This suits a company history, product history, or a sequence of dated achievements.
Give entries in chronological order. Each entry needs a year or readable period label of one to eight characters, a title of at most 32 characters, and an optional description of at most 100 characters. Use only dates and numbers supplied in the request; never invent years, amounts, percentages or dates. Keep period labels human-readable, such as 1998, 1990s, or Q3 2024, never machine timestamps. Make titles and descriptions specific using the supplied facts. ${presentationInstruction("that names the history")}`;

const LIMITS = Object.freeze({ entries: { min: 3, max: 8 }, year: 8, title: 32, description: 100 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: {
        type: "object",
        properties: {
          year: { type: "string", maxLength: LIMITS.year },
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
        },
        required: ["year", "title"],
      },
    },
  },
  required: ["entries"],
};

// Years and markers use the accent, or cycle the styling guide's palette so neighboring entries differ.
export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["cardFill", "iconShape", "iconSize", "iconPaint", "iconShell"].includes(name))),
  ...TIMELINE_STYLE_OPTIONS,
  ...GRID_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntry(entry, index) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  const description = optionalText(entry.description, `${field}.description`, { max: LIMITS.description });
  return {
    year: optionalTimeLabel(requiredText(entry.year, `${field}.year`, { max: LIMITS.year }), `${field}.year`, { max: LIMITS.year }),
    title: requiredText(entry.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  return { ...presentationText(value), entries: value.entries.map(validEntry) };
}

export function render({ title, subtext, entries }, { measureText, options }) {
  const layout = layoutYearGrid(entries, measureText, options);
  return {
    body: React.createElement(YearGridBody, { entries, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
