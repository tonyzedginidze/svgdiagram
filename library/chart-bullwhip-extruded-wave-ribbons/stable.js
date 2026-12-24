import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  optionalUnit,
  seriesSchema,
  validSeries,
} from "svgdiagram-ai/kit";
import { layoutWaveRibbons, WaveRibbonsBody, RANGE_SPREAD } from "./chart-bullwhip-extruded-wave-ribbons.jsx";

export const id = "chart-bullwhip-extruded-wave-ribbons";

const LIMITS = Object.freeze({ categories: [8, 20], series: [3, 5], nonnegative: true, additive: false, unit: 12 });

export const systemInstruction = `Show how much each of three to five linked series swings over eight to twenty ordered periods, and how that swing grows or shrinks from the first series to the last, as stacked solid wave ribbons on one shared period axis and one shared value scale: each row is as tall as its own range, a bracket spans its lowest to highest value, and the chart derives each range's ratio to the first series. It suits weekly orders from consumer demand up to the manufacturer (the bullwhip effect), daily load from a front end through services to a database, monthly price swings from spot to futures to retail, or forecast error from item to region to plant. categories lists the periods in order, each distinct and up to 24 characters. Each series has a distinct name up to 28 characters and exactly one finite nonnegative amount per period, in period order, all in one unit; never omit a period. List the series in chain order, starting with the reference series every ratio compares against (such as end-customer demand). Every series must vary (its highest amount above its lowest), and the widest range may be at most ${RANGE_SPREAD} times the narrowest. The chart derives every range and ratio, so never add them yourself. Give unit (up to ${LIMITS.unit} characters, such as cases, units or ms) only when the request states it. Never invent amounts or periods: every number comes from the request. ${presentationInstruction("that names what grows along the chain")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    ...seriesSchema(LIMITS),
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
  },
  required: ["categories", "series"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const content = validSeries(value, LIMITS);
  const ranges = content.series.map((entry, i) => {
    const range = Math.max(...entry.values) - Math.min(...entry.values);
    if (!(range > 0)) throw new TypeError(`series[${i}].values must vary: its highest amount must be above its lowest`);
    return range;
  });
  if (Math.max(...ranges) > Math.min(...ranges) * RANGE_SPREAD) {
    throw new TypeError(`series ranges spread too far: the widest range may be at most ${RANGE_SPREAD} times the narrowest`);
  }
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...content, ...(unit !== undefined && { unit }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWaveRibbons(parameters, measureText, options, localize);
  return {
    body: React.createElement(WaveRibbonsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
