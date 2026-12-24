import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { VarianceRowsBody, layoutVarianceRows } from "./chart-plan-actual-signed-variance-rows.jsx";

export const id = "chart-plan-actual-signed-variance-rows";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const UNIT_PATTERN = "^(?:\\n|[^\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}])+(?![\\s\\S])";
const metricProperties = { label: text(28), target: { type: "number", minimum: 0 }, value: { type: "number", minimum: 0 } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  itemLabel: text(20),
  targetLabel: text(16),
  valueLabel: text(16),
  unit: { ...text(12), pattern: UNIT_PATTERN },
  metrics: { type: "array", minItems: 2, maxItems: 5, items: { type: "object", additionalProperties: false, properties: metricProperties, required: Object.keys(metricProperties) } },
}, required: ["itemLabel", "targetLabel", "valueLabel", "unit", "metrics"] };
export const systemInstruction = `Compare planned and actual amounts as signed variance rows with the exact source pair beside each row, such as budget against spend, staffing plan against headcount, stock orders against receipts or study hours planned against logged. Give itemLabel up to 20 characters heading the category column, and distinct targetLabel and valueLabel up to 16 characters naming the plan and actual series in the request's own terms and language, such as Plan and Actual or Budget and Spent. Give unit up to 12 characters naming the supplied common unit. Preserve its literal case, repeated spaces and LF-separated source lines, including blank lines; other Unicode control, format and line-separator characters are unsupported. Give two to five metrics in supplied order, each with a distinct label up to 28 characters, finite nonnegative target holding its supplied plan amount, and finite nonnegative value holding its supplied actual amount. All pairs must share one comparable quantity, measurement basis and supplied unit. Preserve every original amount, label and source order. The renderer calculates actual minus plan; a bar extends from the common zero reference toward that signed difference, while equal amounts retain a zero mark without an invented bar. Positive and negative describe arithmetic direction, not favorable performance. Do not infer causes, achievement, completion, percentages, totals, forecasts or a preferred result. Never invent values, plans, units, dates, status or observed outcomes. Identify synthetic examples visibly in presentation text. ${presentationInstruction("that names the plan and actual comparison")}`;
export const options = { ...Object.fromEntries(["cardShape", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const itemLabel = requiredText(value.itemLabel, "itemLabel", { max: 20 });
  const targetLabel = requiredText(value.targetLabel, "targetLabel", { max: 16 });
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: 16 });
  requireDistinctText([targetLabel, valueLabel], "series labels");
  if (typeof value.unit !== "string" || !new RegExp(UNIT_PATTERN, "u").test(value.unit)) throw new TypeError("unit must use literal text and LF source lines; other control, format and line-separator characters are unsupported");
  requiredText(value.unit, "unit", { max: 12 });
  const unit = value.unit;
  requireList(value.metrics, "metrics", { min: 2, max: 5, noun: "plan and actual pairs" });
  const metrics = value.metrics.map((metric, index) => {
    const field = `metrics[${index}]`;
    requireKnownFields(metric, field, metricProperties);
    return { label: requiredText(metric.label, `${field}.label`, { max: 28 }), target: requiredNumber(metric.target, `${field}.target`, { min: 0 }), value: requiredNumber(metric.value, `${field}.value`, { min: 0 }) };
  });
  requireDistinctText(metrics.map(metric => metric.label), "metric labels");
  return { ...presentationText(value), itemLabel, targetLabel, valueLabel, unit, metrics };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutVarianceRows(parameters, measureText, options, localize);
  return { body: React.createElement(VarianceRowsBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
