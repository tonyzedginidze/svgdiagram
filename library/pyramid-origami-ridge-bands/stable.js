import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { OrigamiRidgeBandsBody, layoutOrigamiRidgeBands } from "./pyramid-origami-ridge-bands.jsx";

export const id = "pyramid-origami-ridge-bands";

const LEVEL_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 66 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show four to seven ordered hierarchy levels as stacked full-width horizontal ribbon bands that fold upward at the center into a 3D faceted origami pyramid ridge.
Order levels from the top apex (level 1) down to the broad foundation (last level).
Give each level a concise title (1 to 26 characters), a short description (1 to 66 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the pyramid")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: 4,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        properties: LEVEL_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["levels"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Accent", optional: true },
};

function validLevel(level, index) {
  const field = `levels[${index}]`;
  requireKnownFields(level, field, LEVEL_FIELDS);
  return {
    title: requiredText(level.title, `${field}.title`, { max: 26 }),
    description: requiredText(level.description, `${field}.description`, { max: 66 }),
    icon: requiredIcon(level.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { min: 4, max: 7, noun: "levels" }).map(validLevel);
  return { ...presentationText(value), levels };
}

export function render({ title, subtext, levels }, { measureText, options: renderOptions }) {
  const layout = layoutOrigamiRidgeBands(levels, measureText, renderOptions);
  return {
    body: React.createElement(OrigamiRidgeBandsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
