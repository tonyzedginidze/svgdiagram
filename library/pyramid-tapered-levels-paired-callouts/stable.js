import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, presentationInstruction,
  presentationText, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { PairedPyramidBody, layoutPairedPyramid } from "./pyramid-tapered-levels-paired-callouts.jsx";

export const id = "pyramid-tapered-levels-paired-callouts";
const LIMITS = Object.freeze({ name: 28, title: 28, value: 64, minLevels: 3, maxLevels: 6 });

export const systemInstruction = `Compare exactly two named systems against the same supplied hierarchy of three to six levels. A central pyramid names the levels; aligned left and right callouts show each system's content at that level. Useful for comparing learning programs or operating models with a shared foundation-to-apex structure.
Give sides in left-to-right order, each with a distinct name of up to 28 characters. Give levels in base-to-apex order, preserving the supplied hierarchy and each side's membership. Each level has a distinct title of up to 28 characters and exactly two values of up to 64 characters each, first for the left side and then for the right side. Values are specific informative phrases about that side at that level, using the request's facts and your own knowledge. Preserve supplied pairs and their order. Taper and band areas are schematic, not quantities, relative importance, maturity scores or evidence that either side is better. Numbers, percentages, amounts, dates and durations come only from the request. ${presentationInstruction("that names the shared hierarchy and comparison")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sides: {
      type: "array", minItems: 2, maxItems: 2,
      items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name } }, required: ["name"] },
    },
    levels: {
      type: "array", minItems: LIMITS.minLevels, maxItems: LIMITS.maxLevels,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          values: { type: "array", minItems: 2, maxItems: 2, items: { type: "string", minLength: 1, maxLength: LIMITS.value } },
        },
        required: ["title", "values"],
      },
    },
  },
  required: ["sides", "levels"],
};

const OMITTED_OPTIONS = new Set(["iconShape", "iconSize", "iconPaint", "iconShell"]);
export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !OMITTED_OPTIONS.has(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.sides, "sides", { min: 2, max: 2, noun: "comparison sides" });
  requireList(value.levels, "levels", { min: LIMITS.minLevels, max: LIMITS.maxLevels, noun: "levels" });
  const sides = value.sides.map((side, index) => {
    requireObject(side, `sides[${index}]`);
    return { name: requiredText(side.name, `sides[${index}].name`, { max: LIMITS.name }) };
  });
  const levels = value.levels.map((level, index) => {
    const field = `levels[${index}]`;
    requireObject(level, field);
    requireList(level.values, `${field}.values`, { min: 2, max: 2, noun: "values, one per side" });
    return {
      title: requiredText(level.title, `${field}.title`, { max: LIMITS.title }),
      values: level.values.map((text, side) => requiredText(text, `${field}.values[${side}]`, { max: LIMITS.value })),
    };
  });
  if (new Set(sides.map(side => labelComparisonKey(side.name))).size !== 2) throw new TypeError("sides must have distinct names");
  if (new Set(levels.map(level => labelComparisonKey(level.title))).size !== levels.length) throw new TypeError("levels must have distinct titles");
  return { ...presentationText(value), sides, levels };
}

export function render({ title, subtext, sides, levels }, { measureText, options, label }) {
  const layout = layoutPairedPyramid({ sides, levels }, measureText, options, label);
  return { body: React.createElement(PairedPyramidBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
