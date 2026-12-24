import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DialBankBody, layoutDialBank } from "./chart-speedometer-dial-bank.jsx";

export const id = "chart-speedometer-dial-bank";

const LIMITS = Object.freeze({ metrics: { min: 2, max: 4 }, label: 24, description: 64, targetLabel: 12, prefix: 3, suffix: 8 });

export const systemInstruction =
  `Show ${LIMITS.metrics.min} to ${LIMITS.metrics.max} independent measures side by side as a bank of speedometer dials: each dial is a 270° scale of ten equal segments between its own supplied bounds, filled exactly up to its value with a needle pointing at it, with the value in the dial and the measure's label and note below. ` +
  "Suits KPI dashboards and scorecards such as satisfaction, on-time delivery, utilization, uptime, quota attainment, budget burn or readiness, where each measure has a known range. " +
  "Give metrics in the order supplied, each with a distinct label of 1 to " + LIMITS.label + " characters naming the measure, a description of 1 to " + LIMITS.description + " characters saying specifically what was measured or how, value, and start and end: the numeric bounds of its scale as the request states them or as the measure defines them (0 and 100 for a percentage, -100 and 100 for a net promoter score), with start less than end and value within them. " +
  `Optional target is the supplied goal within the same bounds, marked by a notch on the dial; give targetLabel of 1 to ${LIMITS.targetLabel} characters, naming it in the request's own terms such as Target or Goal, exactly when any metric has a target. ` +
  `Optional prefix up to ${LIMITS.prefix} characters and suffix up to ${LIMITS.suffix} characters preserve the value's supplied unit, such as % or ms; omit unknown units. ` +
  "Give focus, the exact label of one metric, only when the request singles out one measure as the headline; that dial is drawn larger. Never infer a focus from the values. " +
  "All values, bounds and targets come from the request; never invent or round them. " +
  presentationInstruction("that names what the dials measure");

const metricProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", description: "The supplied measurement, within start and end; 87.4 means 87.4 on the metric's own scale." },
  start: { type: "number", description: "Lower bound of the metric's scale." },
  end: { type: "number", description: "Upper bound of the metric's scale, greater than start." },
  target: { type: "number", description: "Optional supplied goal within start and end." },
  prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    metrics: {
      type: "array",
      minItems: LIMITS.metrics.min,
      maxItems: LIMITS.metrics.max,
      items: { type: "object", additionalProperties: false, properties: metricProperties, required: ["label", "description", "value", "start", "end"] },
    },
    focus: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the one metric drawn as the larger headline dial." },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
  },
  required: ["metrics"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMetric(metric, index) {
  const path = `metrics[${index}]`;
  requireObject(metric, path);
  requireKnownFields(metric, path, metricProperties);
  const start = requiredNumber(metric.start, `${path}.start`);
  const end = requiredNumber(metric.end, `${path}.end`);
  if (!(start < end)) throw new TypeError(`${path}.start must be less than ${path}.end`);
  const prefix = optionalUnit(metric.prefix, `${path}.prefix`, { max: LIMITS.prefix });
  const suffix = optionalUnit(metric.suffix, `${path}.suffix`, { max: LIMITS.suffix });
  return {
    label: requiredExactText(metric.label, `${path}.label`, { max: LIMITS.label }),
    description: requiredText(metric.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(metric.value, `${path}.value`, { min: start, max: end }),
    start,
    end,
    ...(metric.target !== undefined && { target: requiredNumber(metric.target, `${path}.target`, { min: start, max: end }) }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const metrics = requireList(value.metrics, "metrics", { ...LIMITS.metrics, noun: "metrics" }).map(validMetric);
  requireDistinctText(metrics.map((metric) => metric.label), "metric labels");
  const focus = value.focus === undefined ? undefined : requiredExactText(value.focus, "focus", { max: LIMITS.label });
  if (focus !== undefined && !metrics.some((metric) => metric.label === focus)) throw new TypeError("focus must be the exact label of one metric");
  const targetLabel = value.targetLabel === undefined ? undefined : requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  if ((targetLabel !== undefined) !== metrics.some((metric) => metric.target !== undefined)) throw new TypeError("Give targetLabel exactly when any metric has a target");
  return { ...presentationText(value), metrics, ...(focus !== undefined && { focus }), ...(targetLabel !== undefined && { targetLabel }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDialBank(parameters, measureText, options, localize);
  return {
    body: React.createElement(DialBankBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
