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
  requiredIcon,
  requiredNumber,
  requiredText,
  optionalText,
  optionalUnit,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { BETTER_DIRECTIONS, SparklineTableBody, layoutSparklineTable } from "./stats-sparkline-table-row-scaled-trends-derived-change.jsx";

export const id = "stats-sparkline-table-row-scaled-trends-derived-change";
const LIMITS = Object.freeze({ categories: [4, 12], category: 6, metrics: [3, 8], label: 28, description: 40, heading: 18, prefix: 3, suffix: 12 });
export const systemInstruction = `Show three to eight supplied metrics as rows of one aligned table over one shared sequence of four to twelve ordered periods: each row has the metric's name, an inline trend line, its current value and its change, with an optional target column. Suits monthly KPI reviews, product health or operations dashboards, regional or channel sales summaries and board packs. itemLabel heads the metric column (such as Metric or KPI), valueLabel heads the current values (such as the final period's name or Current) and changeLabel names the change against the previous period (such as vs Jul or Monthly change), each 1 to ${LIMITS.heading} characters in the request's language. categories holds the distinct period labels of 1 to ${LIMITS.category} characters, oldest first, such as Jan, Q3 or W14. Each metric has a distinct label of 1 to ${LIMITS.label} characters, an optional description of 1 to ${LIMITS.description} characters saying what it counts, exactly one finite value per period in the same order, an optional prefix of 1 to ${LIMITS.prefix} characters such as $ and an optional suffix of 1 to ${LIMITS.suffix} characters such as %, K or hrs. Values, units and targets come only from the request; never invent, round, scale or fill missing periods. The current value is the final period's value and the change is the final value minus the previous one, both derived by the diagram. Include better (higher or lower) only when the request says which direction is favorable; never infer it from the metric name, and leave it out otherwise so the change stays neutral. Include a target only when the request supplies one for that metric, and then also give better, which decides whether the current value meets it; give targetLabel (1 to ${LIMITS.heading} characters, such as Target or Goal) whenever any metric has a target. Each trend line is scaled to its own lowest and highest values, which are marked and labeled. Icons are given for every metric or none: a fitting Tabler id such as tabler:users, tabler:currency-dollar or tabler:clock. ${presentationInstruction("that names the metric set")}`;
const metricProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  values: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "number" } },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  better: { type: "string", enum: BETTER_DIRECTIONS },
  target: { type: "number" },
  icon: { type: "string", minLength: 1 },
};
const heading = { type: "string", minLength: 1, maxLength: LIMITS.heading };
export const responseSchema = {
  type: "object", additionalProperties: false, properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    itemLabel: heading, valueLabel: heading, changeLabel: heading, targetLabel: heading,
    categories: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "string", minLength: 1, maxLength: LIMITS.category } },
    metrics: { type: "array", minItems: LIMITS.metrics[0], maxItems: LIMITS.metrics[1], items: { type: "object", additionalProperties: false, properties: metricProperties, required: ["label", "values"] } },
  }, required: ["itemLabel", "valueLabel", "changeLabel", "categories", "metrics"],
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "colors", "palette", "borderWeight", "shadow", "typography", "iconShape", "iconSize", "iconPaint", "iconShell", "spacing", "finish"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const headings = Object.fromEntries(["itemLabel", "valueLabel", "changeLabel"].map(key => [key, requiredText(value[key], key, { max: LIMITS.heading })]));
  const categories = requireList(value.categories, "categories", { min: LIMITS.categories[0], max: LIMITS.categories[1], noun: "periods" })
    .map((label, index) => requiredText(label, `categories[${index}]`, { max: LIMITS.category }));
  requireDistinctText(categories, "categories");
  const metrics = requireList(value.metrics, "metrics", { min: LIMITS.metrics[0], max: LIMITS.metrics[1], noun: "metrics" }).map((metric, index) => {
    const field = `metrics[${index}]`;
    requireKnownFields(metric, field, metricProperties);
    const values = requireList(metric.values, `${field}.values`, { min: categories.length, max: categories.length, noun: "values, one per period" })
      .map((number, at) => requiredNumber(number, `${field}.values[${at}]`));
    if (!Number.isFinite(sumAmounts([values.at(-1), -values.at(-2)]))) throw new TypeError(`${field}.values must produce a finite final-period change`);
    const result = { label: requiredText(metric.label, `${field}.label`, { max: LIMITS.label }) };
    const description = optionalText(metric.description, `${field}.description`, { max: LIMITS.description });
    if (description !== undefined) result.description = description;
    result.values = values;
    const prefix = optionalUnit(metric.prefix, `${field}.prefix`, { max: LIMITS.prefix });
    const suffix = optionalUnit(metric.suffix, `${field}.suffix`, { max: LIMITS.suffix });
    if (prefix !== undefined) result.prefix = prefix;
    if (suffix !== undefined) result.suffix = suffix;
    if (metric.better !== undefined) result.better = requireChoice(metric.better, `${field}.better`, BETTER_DIRECTIONS);
    if (metric.target !== undefined) {
      result.target = requiredNumber(metric.target, `${field}.target`);
      if (result.better === undefined) throw new TypeError(`${field}.target needs better (higher or lower) to decide whether the current value meets it`);
    }
    if (metric.icon !== undefined) result.icon = requiredIcon(metric.icon, `${field}.icon`);
    return result;
  });
  requireDistinctText(metrics.map(metric => metric.label), "metrics[].label");
  requireAllOrNone(metrics, "icon", "metrics[].icon must be given for every metric or for none");
  const hasTargets = metrics.some(metric => metric.target !== undefined);
  if (hasTargets) headings.targetLabel = requiredText(value.targetLabel, "targetLabel", { max: LIMITS.heading });
  else if (value.targetLabel !== undefined) throw new TypeError("targetLabel is given only when a metric has a target");
  return { ...presentationText(value), ...headings, categories, metrics };
}
export function render({ title, subtext, itemLabel, valueLabel, changeLabel, targetLabel, categories, metrics }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSparklineTable({ itemLabel, valueLabel, changeLabel, targetLabel, categories, metrics }, measureText, options, localize);
  return { body: React.createElement(SparklineTableBody, { metrics, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
