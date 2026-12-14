import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredExactText,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { RankRibbonsBody, layoutRankRibbons } from "./chart-rank-flow-crossing-ribbons-owned-period-datums.jsx";

export const id = "chart-rank-flow-crossing-ribbons-owned-period-datums";
const seriesProperties = {
  id: { type: "string", minLength: 1, maxLength: 24 },
  name: { type: "string", minLength: 1, maxLength: 24 },
  values: { type: "array", minItems: 3, maxItems: 3, items: { type: "integer", minimum: 1, maximum: 3 } },
};
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: 44 },
    periods: { type: "array", minItems: 3, maxItems: 3, items: { type: "string", minLength: 1, maxLength: 18 } },
    series: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", additionalProperties: false, properties: seriesProperties, required: ["id", "name", "values"] } },
  },
  required: ["valueLabel", "periods", "series"],
};
export const systemInstruction = `Show three supplied named identities ranked first, second and third across three explicit reviews, as continuously identifiable ribbons. It suits supplier preference, product popularity or survey priorities. Give exactly three distinct periods of 1–18 characters in supplied order. Give exactly three series, each with an exact distinct id of 1–24 characters, distinct name of 1–24 characters and exactly three supplied values, the integer ranks 1, 2 or 3 in period order. Every period must use each rank exactly once. Ties and missing ranks are unsupported; never break ties, derive ranks from scores, reorder periods or invent observations. Retain series input order and all names independently of rank order.
Within each adjacent-period interval, at most one pair may swap places. More complex simultaneous reorderings are outside this compact composition and must not be silently simplified. Give valueLabel of 1–44 characters naming the ranking criterion and stating, in the request's language, that rank 1 is highest. Rank establishes only supplied ordering, not success, quality or numeric score. Width and material depth are constant and have no quantitative meaning. Actual station centers retain their exact ordinal heights. Inter-period ribbons show identity continuity, not intermediate observations, measured dates, causation or flows joining. Names appear once on their own ribbons, and direct numerals preserve the nine observed ranks.
${presentationInstruction("that names the supplied ranking and its criterion")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accents: { type: "colors", label: "Identity colors", count: 3, optional: true } };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.periods, "periods", { min: 3, max: 3, noun: "review periods" });
  const periods = value.periods.map((period, index) => requiredText(period, `periods[${index}]`, { max: 18 }));
  requireDistinctText(periods, "Review periods");
  requireList(value.series, "series", { min: 3, max: 3, noun: "ranked identities" });
  const series = value.series.map((entry, index) => {
    const field = `series[${index}]`;
    requireKnownFields(entry, field, seriesProperties);
    requireList(entry.values, `${field}.values`, { min: 3, max: 3, noun: "explicit ranks" });
    return {
      id: requiredExactText(entry.id, `${field}.id`, { max: 24 }),
      name: requiredText(entry.name, `${field}.name`, { max: 24 }),
      values: entry.values.map((rank, at) => requiredNumber(rank, `${field}.values[${at}]`, { min: 1, max: 3, integer: true })),
    };
  });
  if (new Set(series.map(entry => entry.id)).size !== 3) throw new TypeError("Ranked identities need distinct exact ids");
  requireDistinctText(series.map(entry => entry.name), "Identity names");
  for (let at = 0; at < 3; at++) {
    if (new Set(series.map(entry => entry.values[at])).size !== 3) throw new TypeError(`Period ${periods[at]} needs distinct ranks 1, 2 and 3; ties are unsupported`);
  }
  for (let interval = 0; interval < 2; interval++) {
    let swaps = 0;
    series.forEach((entry, index) => series.slice(index + 1).forEach(other => {
      if ((entry.values[interval] - other.values[interval]) * (entry.values[interval + 1] - other.values[interval + 1]) < 0) swaps++;
    }));
    if (swaps > 1) throw new TypeError(`Between ${periods[interval]} and ${periods[interval + 1]}, this composition supports at most one pairwise swap`);
  }
  return { ...presentationText(value), valueLabel: requiredText(value.valueLabel, "valueLabel", { max: 44 }), periods, series };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRankRibbons(parameters, measureText, options);
  return { body: React.createElement(RankRibbonsBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
