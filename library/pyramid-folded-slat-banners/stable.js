import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { FoldedSlatBannersBody, layoutFoldedSlatBanners } from "./pyramid-folded-slat-banners.jsx";

export const id = "pyramid-folded-slat-banners";

const LIMITS = Object.freeze({
  levels: [4, 6],
  noteTitle: 24,
  noteDescription: 112,
  title: 26,
  description: 68,
});

export const systemInstruction = `Show a hierarchical model of ${LIMITS.levels[0]}–${LIMITS.levels[1]} layered tiers as overlapping diagonal folded ribbon slats forming a stepped pyramid that folds into full-width horizontal numbered banner tracks on the right, paired with a concise overview note on the upper-left. It suits maturity stacks, capability hierarchies, defense-in-depth layers, and strategic priority ladders.
note is an optional object framing the hierarchy in the open upper-left space: title (up to ${LIMITS.noteTitle} characters) and description (up to ${LIMITS.noteDescription} characters).
levels holds ${LIMITS.levels[0]}–${LIMITS.levels[1]} ordered tiers from top (01, highest/apex) down to foundation (0${LIMITS.levels[1]}). Each level has title (heading on the horizontal banner track, up to ${LIMITS.title} characters), description (concise 1-line explanation beside or beneath the title, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:bulb, tabler:chart-bar, tabler:layers-linked, tabler:shield-check, tabler:arrows-split, or tabler:database). Tier numbers (01, 02, ...) derive automatically; do not prefix titles with numbers. Never invent metrics, dates, or percentages. ${presentationInstruction("that names the pyramid or stack")}`;

const noteSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.noteTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.noteDescription },
  },
  required: ["title", "description"],
};

const levelSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.title },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["title", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    note: noteSchema,
    levels: {
      type: "array",
      minItems: LIMITS.levels[0],
      maxItems: LIMITS.levels[1],
      items: levelSchema,
    },
  },
  required: ["levels"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  let note;
  if (value.note !== undefined) {
    requireObject(value.note, "note");
    requireKnownFields(value.note, "note", noteSchema.properties);
    note = {
      title: requiredText(value.note.title, "note.title", { max: LIMITS.noteTitle }),
      description: requiredText(value.note.description, "note.description", { max: LIMITS.noteDescription }),
    };
  }
  const rawLevels = requireList(value.levels, "levels", {
    min: LIMITS.levels[0],
    max: LIMITS.levels[1],
    noun: "pyramid levels",
  });
  const levels = rawLevels.map((lvl, index) => {
    const field = `levels[${index}]`;
    requireObject(lvl, field);
    requireKnownFields(lvl, field, levelSchema.properties);
    return {
      title: requiredText(lvl.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(lvl.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(lvl.icon, `${field}.icon`),
    };
  });
  requireDistinctText(levels.map((lvl) => lvl.title), "levels.title");
  return {
    ...presentationText(value),
    ...(note !== undefined ? { note } : {}),
    levels,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label }) {
  const layout = layoutFoldedSlatBanners(parameters, measureText, renderOptions, label);
  return {
    body: React.createElement(FoldedSlatBannersBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
