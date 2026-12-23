import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, requiredText,

} from "svgdiagram-ai/kit";
import { PyramidBody, layoutPyramid } from "./pyramid-tapered-levels-right-callouts.jsx";

export const id = "pyramid-tapered-levels-right-callouts";

export const systemInstruction = `Show a supplied hierarchy of three to six levels, ordered from the foundation at the base to the apex at the top, with a specific explanation beside each level. Preserve the supplied level order and relationships. Taper and band areas are schematic and do not establish quantities, rank, importance or maturity. Do not turn an unordered list, chronological sequence or conversion funnel into a hierarchy.
List levels from base to apex. Each level requires a title of one to three words, at most 28 characters, and a description of at most 100 characters. Use the request's facts and your own knowledge for explanations, but never invent numbers, percentages, amounts, dates or durations, and never infer them from the shape. ${presentationInstruction("that names the hierarchy")}`;

const LIMITS = Object.freeze({ levels: { min: 3, max: 6 }, title: 28, description: 100 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.levels.min,
      maxItems: LIMITS.levels.max,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["title", "description"],
      },
    },
  },
  required: ["levels"],
};

const OMITTED_OPTIONS = new Set(["iconShape", "iconSize", "iconPaint", "iconShell"]);
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))), ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validLevel(level, index) {
  const field = `levels[${index}]`;
  requireObject(level, field);
  return {
    title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(level.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" });
  return { ...presentationText(value), levels: value.levels.map(validLevel) };
}

export function render({ title, subtext, levels }, { measureText, options, label }) {
  const layout = layoutPyramid(levels, measureText, options, label);
  return {
    body: React.createElement(PyramidBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
