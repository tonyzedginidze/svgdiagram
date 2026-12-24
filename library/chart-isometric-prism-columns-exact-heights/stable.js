import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireAllOrNone, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { PrismColumnsBody, groupRuns, layoutPrismColumns } from "./chart-isometric-prism-columns-exact-heights.jsx";

export const id = "chart-isometric-prism-columns-exact-heights";
const LIMITS = Object.freeze({ bars: { min: 3, max: 12 }, label: 16, group: 20, groups: { min: 2, max: 4 }, groupBars: { min: 2, max: 6 }, prefix: 3, suffix: 12 });

export const systemInstruction = `Show three to twelve supplied nonnegative amounts of one measure as projected square prisms standing in one row on a shared floor, each prism's height exactly proportional to its amount from a common zero; every prism has the same footprint. Suits revenue by quarter, survey counts by segment, units by region and month, or headcount by team. Keep the supplied order and values exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Give bars with labels of 1–${LIMITS.label} characters and finite numeric values of zero or more. Optional group of 1–${LIMITS.group} characters names the cluster a bar belongs to, such as a region holding its quarters: give it for every bar or for none, with ${LIMITS.groups.min}–${LIMITS.groups.max} groups of ${LIMITS.groupBars.min}–${LIMITS.groupBars.max} consecutive bars each. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the measure")}`;

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  group: { type: "string", minLength: 1, maxLength: LIMITS.group },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "value"] },
    },
  },
  required: ["bars"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validGroups(bars) {
  requireAllOrNone(bars, "group", "Give a group for every bar or for none");
  if (bars[0].group === undefined) return;
  const runs = groupRuns(bars);
  if (new Set(runs.map((run) => run.name)).size !== runs.length) throw new TypeError("Each group's bars must be consecutive");
  if (runs.length < LIMITS.groups.min || runs.length > LIMITS.groups.max) throw new TypeError(`bars must form ${LIMITS.groups.min}–${LIMITS.groups.max} groups`);
  if (runs.some((run) => run.indices.length < LIMITS.groupBars.min || run.indices.length > LIMITS.groupBars.max)) throw new TypeError(`Each group needs ${LIMITS.groupBars.min}–${LIMITS.groupBars.max} bars`);
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "prisms" }).map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    requireKnownFields(bar, field, barProperties);
    if (!Number.isFinite(bar.value) || bar.value < 0) throw new TypeError(`${field}.value must be a finite number of zero or more`);
    const group = optionalText(bar.group, `${field}.group`, { max: LIMITS.group });
    return { label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }), value: bar.value, ...(group !== undefined && { group }) };
  });
  validGroups(bars);
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), bars };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPrismColumns(chart, measureText, options, localize);
  return { body: React.createElement(PrismColumnsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
