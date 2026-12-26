import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, matrixAxisSchema, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText, validateMatrixAxis,
} from "svgdiagram-ai/kit";
import { SpectrumBody, layoutSpectrum } from "./spectrum-pole-labels-positioned-markers.jsx";

export const id = "spectrum-pole-labels-positioned-markers";
const LIMITS = Object.freeze({ levels: { min: 3, max: 7 }, entries: { min: 3, max: 12 }, perLevel: 3, level: 14, title: 28, description: 72 });

export const systemInstruction = `Place three to twelve items along one ordered scale between two named poles, such as a maturity scale from ad hoc to optimized, a stance from conservative to aggressive, or effort from low to high. Give an axis with a label of 1 to 24 characters naming what the scale measures and a low and a high end of 1 to 20 characters each, different from each other. Give three to seven levelNames in order from the low end to the high end, each 1 to ${LIMITS.level} characters and different; they are ordered names, not numbers or scores, so never add numeric values. Give three to twelve entries, each with a title of 1 to ${LIMITS.title} characters, an optional description of 1 to ${LIMITS.description} characters, and a position that is exactly one of the levelNames; at most ${LIMITS.perLevel} items share a level. Keep each item at the level the request puts it at; never move an item, invent an item, or infer a level from the order of the list. Items at one level are drawn together above that level's marker in the supplied order. Not every level needs an item. ${presentationInstruction("that names the scale")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    axis: matrixAxisSchema(),
    levelNames: { type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, items: { type: "string", minLength: 1, maxLength: LIMITS.level } },
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          position: { type: "string", minLength: 1, maxLength: LIMITS.level },
        },
        required: ["title", "position"],
      },
    },
  },
  required: ["axis", "levelNames", "entries"],
};

const SPECTRUM_OPTIONS = Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon")));
export const options = { ...SPECTRUM_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function distinct(values, field) {
  const seen = new Set(values.map(labelComparisonKey));
  if (seen.size !== values.length) throw new TypeError(`${field} must all be different`);
}

export function validate(value) {
  requireObject(value, "parameters");
  const axis = validateMatrixAxis(value.axis, "axis");
  requireList(value.levelNames, "levelNames", { ...LIMITS.levels, noun: "levels" });
  const levelNames = value.levelNames.map((name, index) => requiredText(name, `levelNames[${index}]`, { max: LIMITS.level }));
  distinct(levelNames, "levelNames");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "items" });
  const entries = value.entries.map((item, index) => {
    const field = `entries[${index}]`;
    requireObject(item, field);
    const position = requiredText(item.position, `${field}.position`, { max: LIMITS.level });
    if (!levelNames.includes(position)) throw new TypeError(`${field}.position must be exactly one of the levelNames: ${levelNames.join(", ")}`);
    const description = optionalText(item.description, `${field}.description`, { max: LIMITS.description });
    return { title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }), ...(description !== undefined && { description }), position };
  });
  for (const name of levelNames) {
    if (entries.filter((item) => item.position === name).length > LIMITS.perLevel) throw new TypeError(`entries: at most ${LIMITS.perLevel} items fit at the level ${name}`);
  }
  distinct(entries.map((item) => item.title), "item titles");
  return { ...presentationText(value), axis, levelNames, entries };
}

export function render({ title, subtext, ...spectrum }, { measureText, options }) {
  const layout = layoutSpectrum(spectrum, measureText, options);
  return { body: React.createElement(SpectrumBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
