import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BumpRaceBody, layoutBumpRace } from "./chart-bump-race-braided-lanes.jsx";

export const id = "chart-bump-race-braided-lanes";

const LIMITS = Object.freeze({ series: { min: 3, max: 6 }, periods: { min: 3, max: 6 }, name: 18, period: 12, valueLabel: 44, prefix: 3, suffix: 6 });
const BETTER = Object.freeze(["higher", "lower"]);

export const systemInstruction = `Show how the order of ${LIMITS.series.min} to ${LIMITS.series.max} named competitors changes across ${LIMITS.periods.min} to ${LIMITS.periods.max} periods as a race of braided ribbon lanes: at each period every lane sits at the rank its value earns, rank 1 on top, and lanes that swap places cross, the climber in front. Use for sales regions by bookings, products by downloads, brands by market share, teams by points, funds by return or candidates by poll share.
Give periods, ${LIMITS.periods.min} to ${LIMITS.periods.max} distinct labels of 1 to ${LIMITS.period} characters in time order. Give series in the supplied order, each with a distinct name of 1 to ${LIMITS.name} characters and values, exactly one supplied number per period in period order. better is higher when the largest value ranks first and lower when the smallest does (lap times, cost, defects). No two series may share a value in the same period: ties are not drawn, so never break, nudge or round values to separate them. valueLabel of 1 to ${LIMITS.valueLabel} characters names what decides the rank and which end is first, in the request's language (Ranked by bookings, highest first). Optional prefix of 1 to ${LIMITS.prefix} characters is a supplied currency symbol or code; optional suffix of 1 to ${LIMITS.suffix} characters is the supplied unit or magnitude; omit unknown units. Use only supplied numbers; never invent values, competitors or periods.
${presentationInstruction("that names what the competitors are ranked by")}`;

const seriesProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  values: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "number" }, description: "One supplied value per period, in period order." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    better: { type: "string", enum: BETTER },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "string", minLength: 1, maxLength: LIMITS.period } },
    series: { type: "array", minItems: LIMITS.series.min, maxItems: LIMITS.series.max, items: { type: "object", additionalProperties: false, properties: seriesProperties, required: ["name", "values"] } },
  },
  required: ["valueLabel", "better", "periods", "series"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSeries(entry, index, periods) {
  const path = `series[${index}]`;
  requireKnownFields(entry, path, seriesProperties);
  const values = requireList(entry.values, `${path}.values`, { min: periods.length, max: periods.length, noun: "values, one per period" });
  return {
    name: requiredText(entry.name, `${path}.name`, { max: LIMITS.name }),
    values: values.map((value, at) => requiredNumber(value, `${path}.values[${at}]`)),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map((period, index) => requiredText(period, `periods[${index}]`, { max: LIMITS.period }));
  requireDistinctText(periods, "period labels");
  const series = requireList(value.series, "series", { ...LIMITS.series, noun: "series" }).map((entry, index) => validSeries(entry, index, periods));
  requireDistinctText(series.map((entry) => entry.name), "series names");
  periods.forEach((period, at) => {
    const values = series.map((entry) => entry.values[at]);
    if (new Set(values).size !== values.length) throw new TypeError(`Two series share a value in ${period}; tied ranks are not drawn`);
  });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    better: requireChoice(value.better, "better", BETTER),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    periods,
    series,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBumpRace(parameters, measureText, options, localize);
  return { body: React.createElement(BumpRaceBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
