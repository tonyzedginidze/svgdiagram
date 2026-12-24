import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireKnownFields, requireList, requiredNumber, requiredText, seriesSchema, sumAmounts, validSeries } from "svgdiagram-ai/kit";
import { DivergingScaleBody, layoutDivergingScale } from "./chart-diverging-scale-neutral-centered-rows.jsx";

export const id = "chart-diverging-scale-neutral-centered-rows";
const KINDS = Object.freeze(["lowest", "lower", "neutral", "higher", "highest"]);
const LIMITS = Object.freeze({ categories: [2, 3], series: [5, 5], nonnegative: true, additive: true });
const DISPLAY_PATTERN = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const UNIT_PATTERN = "^(?:\\n|[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}])+(?![\\s\\S])";
const source = seriesSchema(LIMITS);
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  categories: { ...source.categories, items: { ...source.categories.items, pattern: DISPLAY_PATTERN } },
  series: { ...source.series, items: { ...source.series.items, additionalProperties: false, properties: {
    ...source.series.items.properties,
    name: { ...source.series.items.properties.name, pattern: DISPLAY_PATTERN },
    kind: { type: "string", enum: KINDS },
    values: { ...source.series.items.properties.values, items: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER } },
  }, required: ["name", "kind", "values"] } },
  unit: { type: "string", minLength: 1, maxLength: 12, pattern: UNIT_PATTERN },
}, required: ["categories", "series", "unit"] };
export const options = { ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };
export const systemInstruction = `Compare how complete supplied counts split across one explicitly supplied ordered five-class scale for two or three groups, such as survey agreement by customer segment, review star ratings by product, risk ratings by business unit, grades by team or difficulty ratings by release. Give categories as distinct supplied group names of 1–24 characters in source order. Give exactly five series in the supplied lowest-to-highest class order; their kind values must be lowest, lower, neutral, higher, highest respectively. Each class has a distinct supplied name of 1–28 characters and values with exactly one nonnegative safe-integer count per group, including known zeros. Class roles and wording must come from the request; never infer a neutral class, reverse the scale or classify words by their apparent meaning. Every count must belong to exactly one supplied class; missing counts are not zero. Derived group totals must remain safe integers. Category and class names are single-line semantic text, excluding Unicode control, format and line-separator characters. Give one common literal unit of 1–12 source characters, preserving case, spaces and LF-separated source lines including blank lines; other control, format and line-separator characters are unsupported. Rows normalize by their actual supplied total. Lower classes extend left, higher classes right, and half of the neutral class appears on each side of the center; the full neutral count remains in the exact ledger. A–E are source-class keys, never scores or ranks. A zero-total row has no proportional marks and keeps its complete zero ledger. Preserve supplied group/class order and every name and count. The share ruler describes composition rather than signed quantities or distances between classes. Do not infer favorability, an aggregate score, winner, recommendation, missing counts, representativeness, confidence, significance, probabilities or successful outcomes. Identify fictional counts visibly. ${presentationInstruction("that names the compared groups and scale")}`;

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.categories, "categories", { min: 2, max: 3, noun: "groups" });
  value.categories.forEach((label, index) => { if (typeof label === "string" && !new RegExp(DISPLAY_PATTERN, "u").test(label)) throw new TypeError(`categories[${index}] must be supported single-line text`); });
  requireList(value.series, "series", { min: 5, max: 5, noun: "ordered scale classes" });
  const kinds = value.series.map((entry, index) => {
    const field = `series[${index}]`;
    requireKnownFields(entry, field, responseSchema.properties.series.items.properties);
    if (typeof entry.name === "string" && !new RegExp(DISPLAY_PATTERN, "u").test(entry.name)) throw new TypeError(`${field}.name must be supported single-line text`);
    const kind = requireChoice(entry.kind, `${field}.kind`, KINDS);
    if (kind !== KINDS[index]) throw new TypeError(`${field}.kind must be ${KINDS[index]} in the explicit supplied five-class order`);
    return kind;
  });
  const content = validSeries(value, LIMITS);
  content.series.forEach((entry, index) => entry.values.forEach((count, segment) => requiredNumber(count, `series[${index}].values[${segment}]`, { min: 0, max: Number.MAX_SAFE_INTEGER, integer: true })));
  content.categories.forEach((_, index) => requiredNumber(sumAmounts(content.series.map(entry => entry.values[index])), `categories[${index}] total`, { min: 0, max: Number.MAX_SAFE_INTEGER, integer: true }));
  if (typeof value.unit !== "string" || !new RegExp(UNIT_PATTERN, "u").test(value.unit)) throw new TypeError("unit must preserve supported literal source text and LF lines without other controls or separators");
  requiredText(value.unit, "unit", { max: 12 });
  return { ...presentationText(value), ...content, series: content.series.map((entry, index) => ({ ...entry, kind: kinds[index] })), unit: value.unit };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDivergingScale(parameters, measureText, options, localize);
  return { body: React.createElement(DivergingScaleBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
