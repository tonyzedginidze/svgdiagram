import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject, requiredIcon, requiredText, optionalUnit } from "svgdiagram-ai/kit";
import { RankedListBody, layoutRankedList } from "./ranked-list-number-badges-value-bars.jsx";
export const id = "ranked-list-number-badges-value-bars";
export const systemInstruction = `Show three to ten supplied ranked entries with numbered badges and optional comparable value bars. Each entry requires a supplied integer rank from 1 to 999 and label of 1–40 characters. Preserve supplied nondecreasing rank order, ties and gaps exactly; never sort or renumber. When the request explicitly gives ranking order without printed numbers, its positions may supply the ranks. Never infer a ranking from unordered entries or numerical values. Values may increase when lower is better, or reflect a different measure from the ranking criterion. Optional finite numeric value of zero or more must appear on every entry or none; values must share the same quantity and unit. Bars share zero and scale to the largest supplied amount, not rank or completion. Zero and all-zero data are valid; negative values require another chart. Optional prefix of 1–3 characters and suffix of 1–12 characters are supplied common currency/unit text, allowed only with values. Never invent numbers, values, percentages, dates, units or source claims, or round supplied amounts. Optional icon identifier of 1–64 characters must appear on every entry or none and use supported icons. ${presentationInstruction("that names the ranking and its criterion")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES, prefix: { type: "string", minLength: 1, maxLength: 3 }, suffix: { type: "string", minLength: 1, maxLength: 12 }, entries: { type: "array", minItems: 3, maxItems: 10, items: { type: "object", properties: { rank: { type: "integer", minimum: 1, maximum: 999 }, label: { type: "string", minLength: 1, maxLength: 40 }, icon: { type: "string", minLength: 1, maxLength: 64 }, value: { type: "number", minimum: 0 } }, required: ["rank", "label"] } } }, required: ["entries"] };
export const options = { ...Object.fromEntries(["colors", "palette", "typography", "spacing", "iconShape", "iconSize", "iconPaint", "iconShell"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };
export function validate(value) {
  requireObject(value, "parameters"); requireList(value.entries, "entries", { min: 3, max: 10, noun: "entries" });
  const entries = value.entries.map((entry, index) => {
    const field = `entries[${index}]`; requireObject(entry, field);
    if (!Number.isInteger(entry.rank) || entry.rank < 1 || entry.rank > 999) throw new TypeError(`${field}.rank must be an integer from 1 to 999`);
    if (index && entry.rank < value.entries[index - 1].rank) throw new TypeError("Entries must preserve nondecreasing supplied rank order");
    if (entry.value !== undefined && (!Number.isFinite(entry.value) || entry.value < 0)) throw new TypeError(`${field}.value must be a finite nonnegative number when supplied`);
    const icon = optionalText(entry.icon, `${field}.icon`, { max: 64 });
    return { rank: entry.rank, label: requiredText(entry.label, `${field}.label`, { max: 40 }), ...(icon !== undefined && { icon: requiredIcon(icon, `${field}.icon`) }), ...(entry.value !== undefined && { value: entry.value }) };
  });
  requireAllOrNone(entries, "icon", "Supply icons for every entry or none"); requireAllOrNone(entries, "value", "Supply values for every entry or none");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 }), suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  if ((prefix !== undefined || suffix !== undefined) && entries[0].value === undefined) throw new TypeError("Prefix and suffix require values");
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), entries };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) { const layout = layoutRankedList(parameters, measureText, options, localize); return { body: React.createElement(RankedListBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } }; }
export default { id, systemInstruction, responseSchema, options, validate, render };
