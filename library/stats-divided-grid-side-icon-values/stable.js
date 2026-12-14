import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { StatGridBody, layoutStatGrid } from "./stats-divided-grid-side-icon-values.jsx";
export const id = "stats-divided-grid-side-icon-values";
export const systemInstruction = `Show two to six supplied separate figures in a divided grid, each with an icon, its exact display value and a short label. Use for product usage, company facts or event results. Preserve every supplied figure and its order; never discard figures to fill a grid, invent missing figures or compute new ones. Each stat has an icon id, a value up to 12 characters containing at least one decimal digit, and a label up to 36 characters. Preserve supplied value formatting including signs, currency, percentages, units and ratios, such as 12,400, 98.6%, $3.2M or 24/7. Values are displayed text, not plotted quantities or shares. Never infer growth, status, rankings, dates or research claims. ${presentationInstruction("that names the supplied figures")}
Icons: use a fitting Tabler icon such as tabler:users, tabler:world or tabler:clock. For a named product, company or technology use its thesvg-color logo, choosing the -light variant when both variants exist, such as thesvg-color:github-light.`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES,
  stats: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", properties: {
    icon: { type: "string", minLength: 1, maxLength: 64 }, value: { type: "string", minLength: 1, maxLength: 12, pattern: "[0-9]" }, label: { type: "string", minLength: 1, maxLength: 36 },
  }, required: ["icon", "value", "label"] } },
}, required: ["stats"] };
export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
function validStat(stat, index) {
  const field = `stats[${index}]`;
  requireObject(stat, field);
  const value = requiredText(stat.value, `${field}.value`, { max: 12 });
  if (!/[0-9]/.test(value)) throw new TypeError(`${field}.value must contain a supplied decimal digit`);
  return { icon: requiredIcon(stat.icon, `${field}.icon`), value, label: requiredText(stat.label, `${field}.label`, { max: 36 }) };
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stats, "stats", { min: 2, max: 6, noun: "stats" });
  return { ...presentationText(value), stats: value.stats.map(validStat) };
}
export function render({ title, subtext, stats }, { measureText, options }) {
  const layout = layoutStatGrid(stats, measureText, options);
  return { body: React.createElement(StatGridBody, { stats, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
