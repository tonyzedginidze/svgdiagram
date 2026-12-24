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
  optionalUnit,
} from "svgdiagram-ai/kit";
import { BETTER_DIRECTIONS, TrendCardsBody, layoutTrendCards } from "./stats-trend-cards-sparkline-current-value.jsx";

export const id = "stats-trend-cards-sparkline-current-value";
const LIMITS = Object.freeze({ categories: [4, 12], category: 6, metrics: [3, 8], label: 28, prefix: 3, suffix: 12 });
export const systemInstruction = `Show three to eight supplied metrics as a grid of trend cards over one shared sequence of four to twelve ordered periods. Suits monthly or weekly dashboards, quarterly business reviews, product, sales, support, finance and operations metrics. categories holds the distinct period labels of 1 to ${LIMITS.category} characters, oldest first, such as Jan, Q3 or W14. Each metric has a distinct label of 1 to ${LIMITS.label} characters, exactly one finite nonnegative value per period in the same order, an optional prefix of 1 to ${LIMITS.prefix} characters such as $ and an optional suffix of 1 to ${LIMITS.suffix} characters such as %, K or orders. Values and units come only from the request; never invent, round, scale or fill missing periods. The headline is the final period's value and the change is the final value minus the previous one, both derived by the diagram. Include better (higher or lower) only when the request says which direction is favorable; never infer it from the metric name, and leave it out otherwise so the change stays neutral. Icons are given for every metric or none: a fitting Tabler id such as tabler:currency-dollar, tabler:shopping-cart or tabler:percentage. ${presentationInstruction("that names the metric set")}`;
const metricProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  values: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "number", minimum: 0 } },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  better: { type: "string", enum: BETTER_DIRECTIONS },
  icon: { type: "string", minLength: 1 },
};
export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: { type: "array", minItems: LIMITS.categories[0], maxItems: LIMITS.categories[1], items: { type: "string", minLength: 1, maxLength: LIMITS.category } },
    metrics: { type: "array", minItems: LIMITS.metrics[0], maxItems: LIMITS.metrics[1], items: { type: "object", additionalProperties: false, properties: metricProperties, required: ["label", "values"] } },
  }, required: ["categories", "metrics"],
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "colors", "palette", "borderWeight", "shadow", "typography", "iconShape", "iconSize", "iconPaint", "iconShell", "spacing", "finish"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  const categories = requireList(value.categories, "categories", { min: LIMITS.categories[0], max: LIMITS.categories[1], noun: "periods" })
    .map((label, index) => requiredText(label, `categories[${index}]`, { max: LIMITS.category }));
  requireDistinctText(categories, "categories");
  const metrics = requireList(value.metrics, "metrics", { min: LIMITS.metrics[0], max: LIMITS.metrics[1], noun: "metrics" }).map((metric, index) => {
    const field = `metrics[${index}]`;
    requireKnownFields(metric, field, metricProperties);
    const values = requireList(metric.values, `${field}.values`, { min: categories.length, max: categories.length, noun: "values, one per period" })
      .map((number, at) => requiredNumber(number, `${field}.values[${at}]`, { min: 0 }));
    const result = { label: requiredText(metric.label, `${field}.label`, { max: LIMITS.label }), values };
    const prefix = optionalUnit(metric.prefix, `${field}.prefix`, { max: LIMITS.prefix });
    const suffix = optionalUnit(metric.suffix, `${field}.suffix`, { max: LIMITS.suffix });
    if (prefix !== undefined) result.prefix = prefix;
    if (suffix !== undefined) result.suffix = suffix;
    if (metric.better !== undefined) result.better = requireChoice(metric.better, `${field}.better`, BETTER_DIRECTIONS);
    if (metric.icon !== undefined) result.icon = requiredIcon(metric.icon, `${field}.icon`);
    return result;
  });
  requireDistinctText(metrics.map(metric => metric.label), "metrics[].label");
  requireAllOrNone(metrics, "icon", "metrics[].icon must be given for every metric or for none");
  return { ...presentationText(value), categories, metrics };
}
export function render({ title, subtext, categories, metrics }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTrendCards({ categories, metrics }, measureText, options, localize);
  return { body: React.createElement(TrendCardsBody, { metrics, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
