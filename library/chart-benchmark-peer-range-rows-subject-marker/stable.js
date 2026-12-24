import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { BenchmarkBody, layoutBenchmark } from "./chart-benchmark-peer-range-rows-subject-marker.jsx";

export const id = "chart-benchmark-peer-range-rows-subject-marker";

const LIMITS = Object.freeze({ metrics: { min: 2, max: 8 }, label: 32, prefix: 3, suffix: 12, subjectLabel: 28, peerLabel: 40 });
const BETTER = Object.freeze(["higher", "lower"]);
// A digit in a prefix, or at the start of a suffix, would read as part of the amount it is attached to.
const PREFIX_PATTERN = "^\\D+$";
const SUFFIX_PATTERN = "^\\D";

export const systemInstruction = `Show how one subject compares with a peer group on ${LIMITS.metrics.min}–${LIMITS.metrics.max} metrics, one row per metric on its own scale: a bar spans the peer minimum to maximum, an optional darker band spans the peer 25th to 75th percentile, a tick marks the peer median and an accent marker shows the subject's own value. It suits company or product benchmarks, a store or region against its network, salary or price positioning against a market, and a team against its organization.
Give subjectLabel, the subject's name, at most ${LIMITS.subjectLabel} characters, and peerLabel, the peer group's name, at most ${LIMITS.peerLabel} characters (such as Public SaaS peers), in the request's own terms and language.
For each metric give a distinct label of at most ${LIMITS.label} characters, shortening a longer metric name; an optional prefix of at most ${LIMITS.prefix} characters (a currency symbol or code such as $ or EUR, without digits) and an optional suffix of at most ${LIMITS.suffix} characters (a unit or magnitude such as %, months or M), each only when the request supplies it; omit an absent prefix or suffix key entirely (a dollar amount gives prefix $ and no suffix key), never an empty string; start (the peer minimum), median (the peer median) and end (the peer maximum); lowerQuartile and upperQuartile (the peer 25th and 75th percentiles) only when the request supplies them for every metric, otherwise leave them out of every metric; and value, the subject's value, which may lie outside the peer range. Keep start ≤ lowerQuartile ≤ median ≤ upperQuartile ≤ end. Give better as higher or lower only when the request says which direction is favorable for that metric; otherwise leave it out. Every row has its own scale, so metrics may use different units.
Keep the supplied metric order and exact numbers. Use only numbers supplied by the request; never invent values, medians, percentiles, ranges, units or directions. ${presentationInstruction("that names the benchmark")}`;

const metricProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  start: { type: "number" },
  lowerQuartile: { type: "number" },
  median: { type: "number" },
  upperQuartile: { type: "number" },
  end: { type: "number" },
  value: { type: "number" },
  better: { type: "string", enum: BETTER },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix, pattern: PREFIX_PATTERN },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix, pattern: SUFFIX_PATTERN },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subjectLabel: { type: "string", minLength: 1, maxLength: LIMITS.subjectLabel },
    peerLabel: { type: "string", minLength: 1, maxLength: LIMITS.peerLabel },
    metrics: {
      type: "array", minItems: LIMITS.metrics.min, maxItems: LIMITS.metrics.max,
      items: { type: "object", properties: metricProperties, required: ["label", "start", "median", "end", "value"], additionalProperties: false },
    },
  },
  required: ["subjectLabel", "peerLabel", "metrics"],
};

export const options = {
  cardShape: DESIGN_STYLE_OPTIONS.cardShape,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validMetric(metric, field) {
  requireKnownFields(metric, field, metricProperties);
  if ((metric.lowerQuartile === undefined) !== (metric.upperQuartile === undefined)) {
    throw new TypeError(`${field} needs lowerQuartile and upperQuartile together, or neither`);
  }
  const quartiles = metric.lowerQuartile !== undefined;
  const peers = (quartiles ? ["start", "lowerQuartile", "median", "upperQuartile", "end"] : ["start", "median", "end"])
    .map((key) => [key, requiredNumber(metric[key], `${field}.${key}`)]);
  if (peers.some(([, amount], i) => i > 0 && amount < peers[i - 1][1])) {
    throw new TypeError(`${field} needs ${peers.map(([key]) => key).join(" ≤ ")}; got ${peers.map(([, amount]) => amount).join(", ")}`);
  }
  const { start, lowerQuartile, median, upperQuartile, end } = Object.fromEntries(peers);
  const prefix = optionalUnit(metric.prefix, `${field}.prefix`, { max: LIMITS.prefix });
  const suffix = optionalUnit(metric.suffix, `${field}.suffix`, { max: LIMITS.suffix });
  if (prefix !== undefined && !new RegExp(PREFIX_PATTERN, "u").test(prefix)) throw new TypeError(`${field}.prefix "${prefix}" must not contain digits, which would read as part of the amount`);
  if (suffix !== undefined && !new RegExp(SUFFIX_PATTERN, "u").test(suffix)) throw new TypeError(`${field}.suffix "${suffix}" must not start with a digit, which would read as part of the amount`);
  const better = metric.better === undefined ? undefined : requireChoice(metric.better, `${field}.better`, BETTER);
  return {
    label: requiredText(metric.label, `${field}.label`, { max: LIMITS.label }),
    start,
    ...(quartiles && { lowerQuartile }),
    median,
    ...(quartiles && { upperQuartile }),
    end,
    value: requiredNumber(metric.value, `${field}.value`),
    ...(better !== undefined && { better }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.metrics, "metrics", { ...LIMITS.metrics, noun: "metrics" });
  const metrics = v.metrics.map((metric, i) => validMetric(metric, `metrics[${i}]`));
  requireDistinctText(metrics.map((metric) => metric.label), "metrics[].label");
  requireAllOrNone(metrics, "lowerQuartile", "metrics need lowerQuartile and upperQuartile on every metric or on none");
  const subjectLabel = requiredText(v.subjectLabel, "subjectLabel", { max: LIMITS.subjectLabel });
  const peerLabel = requiredText(v.peerLabel, "peerLabel", { max: LIMITS.peerLabel });
  requireDistinctText([subjectLabel, peerLabel], "subjectLabel and peerLabel");
  return { ...presentationText(v), subjectLabel, peerLabel, metrics };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBenchmark(v, measureText, options, localize);
  return {
    body: React.createElement(BenchmarkBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
