import React from "react";
import { englishLabels, PLOT_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { RankPathsBody, layoutRankPaths } from "./chart-three-period-keyed-rank-paths.jsx";

export const id = "chart-three-period-keyed-rank-paths";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const KEY_PATTERN = "^[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]+(?![\\s\\S])";
const seriesProperties = { id: { ...text(3), pattern: KEY_PATTERN }, name: text(28), values: { type: "array", minItems: 3, maxItems: 3, items: { type: "integer", minimum: 1, maximum: 6 } } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  periods: { type: "array", minItems: 3, maxItems: 3, items: text(18) },
  series: { type: "array", minItems: 2, maxItems: 5, items: { type: "object", additionalProperties: false, properties: seriesProperties, required: Object.keys(seriesProperties) } },
}, required: ["periods", "series"] };
export const systemInstruction = `Show exact supplied ordinal ranks for named identities, such as products, teams, suppliers, candidates or options, across three reviews or periods. Give exactly three distinct periods up to 18 characters in supplied order; horizontal gaps are schematic, not proportional elapsed time. Give two to five series in supplied source order, each with a distinct exact id, a short display key of 1 to 3 capital letters or digits starting with a letter drawn beside its name and in the middle period (such as A, AN or B2, never a slug like baker1), distinct name up to 28 naming its identity, and exactly three values holding its explicitly supplied integer ranks from 1 to 6, one per period. Rank 1 is highest; retain every rank, identity and gap without sorting, renumbering or deriving ranks from numerical amounts. Within any one period every series must have a distinct rank; ties are outside this supported contract and must never be hidden by offsets or arbitrary tie breaking. Both endpoint names retain their original rank positions. The literal middle-period key sits between two ports of that one period field; those ports represent one supplied rank, not separate observations. Lines track the same identity between supplied ranks, not intermediate observations or measured quantities. Colors identify series, not favorable outcomes or status. A higher rank establishes only the supplied ordering, not success, quality, agreement, probability or an achieved result. Never invent ranks, periods, quantities, observations, dates, scores or missing entries. Identify synthetic examples visibly and name the ranking criterion in presentation text. ${presentationInstruction("that names the supplied ranking and its criterion")}`;
export const options = { ...PLOT_STYLE_OPTIONS, colors: { ...PLOT_STYLE_OPTIONS.colors, default: "palette" }, accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.periods, "periods", { min: 3, max: 3, noun: "supplied review periods" });
  const periods = value.periods.map((period, index) => requiredText(period, `periods[${index}]`, { max: 18 }));
  requireDistinctText(periods, "period names");
  requireList(value.series, "series", { min: 2, max: 5, noun: "ranked identities" });
  const series = value.series.map((entry, index) => {
    const field = `series[${index}]`;
    requireKnownFields(entry, field, seriesProperties);
    if (typeof entry.id !== "string" || !new RegExp(KEY_PATTERN, "u").test(entry.id)) throw new TypeError(`${field}.id must be a literal single-line key without control, format or line-separator characters`);
    requireList(entry.values, `${field}.values`, { min: 3, max: 3, noun: "explicit ordinal ranks" });
    return { id: requiredExactText(entry.id, `${field}.id`, { max: 3 }), name: requiredText(entry.name, `${field}.name`, { max: 28 }), values: entry.values.map((rank, at) => requiredNumber(rank, `${field}.values[${at}]`, { min: 1, max: 6, integer: true })) };
  });
  if (new Set(series.map(entry => entry.id)).size !== series.length) throw new TypeError("Series ids must remain distinct exact identifiers");
  requireDistinctText(series.map(entry => entry.name), "series names");
  periods.forEach((period, at) => {
    const assigned = new Map();
    series.forEach((entry, index) => {
      const rank = entry.values[at];
      if (assigned.has(rank)) throw new TypeError(`periods[${at}] (${period}) has unsupported rank ${rank} tied by series[${assigned.get(rank)}] and series[${index}] (${series[assigned.get(rank)].id}, ${entry.id})`);
      assigned.set(rank, index);
    });
  });
  return { ...presentationText(value), periods, series };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRankPaths(parameters, measureText, options, localize);
  return { body: React.createElement(RankPathsBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
