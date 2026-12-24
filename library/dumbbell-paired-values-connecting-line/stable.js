import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredText, optionalUnit } from "svgdiagram-ai/kit";
import { DumbbellBody, layoutDumbbell } from "./dumbbell-paired-values-connecting-line.jsx";

export const id = "dumbbell-paired-values-connecting-line";
const LIMITS = Object.freeze({ changes: { min: 3, max: 10 }, aspect: 28, side: 16, prefix: 3, suffix: 12 });

export const systemInstruction = `Compare two supplied values of the same measure for each of three to ten items, such as before and after, last year and this year, or actual and target, as two dots joined by a line on one shared numeric axis. Give three to ten changes in the supplied order, each with an aspect of 1–${LIMITS.aspect} characters naming what is measured, and a finite numeric before and after value, kept exactly as supplied; never sort, round or invent values. Name the two sides once with beforeLabel and afterLabel, each 1–${LIMITS.side} characters and different (such as 2024 and 2025, or Actual and Target); the same two sides apply to every change. Every aspect is distinct. All values share one quantity and unit. The line shows the gap, not whether it is good or bad. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. More than two values per item, a single value per item, or shares of one whole need another chart. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the comparison")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    beforeLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    afterLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    changes: {
      type: "array",
      minItems: LIMITS.changes.min,
      maxItems: LIMITS.changes.max,
      items: { type: "object", properties: { aspect: { type: "string", minLength: 1, maxLength: LIMITS.aspect }, before: { type: "number" }, after: { type: "number" } }, required: ["aspect", "before", "after"] },
    },
  },
  required: ["beforeLabel", "afterLabel", "changes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accents: { type: "colors", count: 2, label: "Before and after colors", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.changes, "changes", { ...LIMITS.changes, noun: "changes" });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", { max: LIMITS.side });
  const afterLabel = requiredText(value.afterLabel, "afterLabel", { max: LIMITS.side });
  requireDistinctText([beforeLabel, afterLabel], "beforeLabel and afterLabel");
  const changes = value.changes.map((row, index) => {
    const field = `changes[${index}]`;
    requireObject(row, field);
    for (const side of ["before", "after"]) if (!Number.isFinite(row[side])) throw new TypeError(`${field}.${side} must be a finite number`);
    return { aspect: requiredText(row.aspect, `${field}.aspect`, { max: LIMITS.aspect }), before: row.before, after: row.after };
  });
  requireDistinctText(changes.map((row) => row.aspect), "aspects");
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), beforeLabel, afterLabel, changes };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDumbbell(chart, measureText, options, localize);
  return { body: React.createElement(DumbbellBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
