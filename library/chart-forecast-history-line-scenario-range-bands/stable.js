import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requiredText,
  optionalUnit,
  requiredNumber,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { layoutForecast, ForecastBody } from "./chart-forecast-history-line-scenario-range-bands.jsx";

export const id = "chart-forecast-history-line-scenario-range-bands";

const LIMITS = Object.freeze({ actual: [3, 8], forecast: [2, 5], period: 12, label: 16, scenario: 24 });

export const systemInstruction = `Show one measure's supplied actual history as a solid line over ${LIMITS.actual[0]}–${LIMITS.actual[1]} ordered periods, continued by ${LIMITS.forecast[0]}–${LIMITS.forecast[1]} forecast periods drawn as a dashed base scenario inside a shaded range between a low and a high scenario. It suits revenue or bookings outlooks, headcount or demand plans, cost projections, user growth targets and capacity forecasts. categories are the distinct, equally spaced period labels up to ${LIMITS.period} characters in time order, actual periods first and then forecast periods. values holds one finite actual value for each actual period, so its length sets where the forecast begins. valueLabel (up to ${LIMITS.label}) names the actual span, such as Actual or Reported, and forecastLabel (up to ${LIMITS.label}) names the forecast span, such as Forecast or Plan; they differ. scenarios holds exactly three supplied scenarios in low, base, high order, each with a distinct name up to ${LIMITS.scenario} characters and exactly one finite value per forecast period; in every period low ≤ base ≤ high. The shaded range is the span between the supplied low and high scenarios, not a statistical confidence interval; never derive scenarios from growth rates or invent values. When the request gives a single forecast value for a period, use it as that period's low, base and high value rather than inventing a range, and never turn other series such as competitors, targets or benchmarks into scenarios. Negative and zero values are valid. All values share one unit and magnitude. Optional prefix up to 3 characters and suffix up to 12 preserve supplied units; omit unknown units. Every number comes from the request. ${presentationInstruction("that names the forecast measure")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    categories: {
      type: "array",
      items: textSchema(LIMITS.period),
      minItems: LIMITS.actual[0] + LIMITS.forecast[0],
      maxItems: LIMITS.actual[1] + LIMITS.forecast[1],
    },
    values: { type: "array", items: { type: "number" }, minItems: LIMITS.actual[0], maxItems: LIMITS.actual[1] },
    valueLabel: textSchema(LIMITS.label),
    forecastLabel: textSchema(LIMITS.label),
    scenarios: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: textSchema(LIMITS.scenario),
          values: { type: "array", items: { type: "number" }, minItems: LIMITS.forecast[0], maxItems: LIMITS.forecast[1] },
        },
        required: ["name", "values"],
      },
      minItems: 3,
      maxItems: 3,
    },
    prefix: textSchema(3),
    suffix: textSchema(12),
  },
  required: ["categories", "values", "valueLabel", "forecastLabel", "scenarios"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validNumbers(value, field, [min, max], noun) {
  requireList(value, field, { min, max, noun });
  return value.map((number, index) => requiredNumber(number, `${field}[${index}]`));
}

function units(v) {
  const prefix = optionalUnit(v.prefix, "prefix", { max: 3 }),
    suffix = optionalUnit(v.suffix, "suffix", { max: 12 });
  return { ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.categories, "categories", { min: LIMITS.actual[0] + LIMITS.forecast[0], max: LIMITS.actual[1] + LIMITS.forecast[1], noun: "periods" });
  const categories = v.categories.map((label, index) => requiredText(label, `categories[${index}]`, { max: LIMITS.period }));
  requireDistinctText(categories, "categories");
  const values = validNumbers(v.values, "values", LIMITS.actual, "actual values");
  const forecastCount = categories.length - values.length;
  if (forecastCount < LIMITS.forecast[0] || forecastCount > LIMITS.forecast[1]) {
    throw new TypeError(`categories must list ${LIMITS.forecast[0]}–${LIMITS.forecast[1]} forecast periods after the ${values.length} actual periods in values`);
  }
  const valueLabel = requiredText(v.valueLabel, "valueLabel", { max: LIMITS.label }),
    forecastLabel = requiredText(v.forecastLabel, "forecastLabel", { max: LIMITS.label });
  requireDistinctText([valueLabel, forecastLabel], "valueLabel and forecastLabel");
  requireList(v.scenarios, "scenarios", { min: 3, max: 3, noun: "scenarios (low, base, high)" });
  const scenarios = v.scenarios.map((scenario, index) => {
    requireObject(scenario, `scenarios[${index}]`);
    const name = requiredText(scenario.name, `scenarios[${index}].name`, { max: LIMITS.scenario });
    const scenarioValues = validNumbers(scenario.values, `scenarios[${index}].values`, [forecastCount, forecastCount], "forecast values");
    return { name, values: scenarioValues };
  });
  requireDistinctText(scenarios.map((scenario) => scenario.name), "scenarios[].name");
  categories.slice(values.length).forEach((period, index) => {
    const [low, base, high] = scenarios.map((scenario) => scenario.values[index]);
    if (!(low <= base && base <= high)) {
      throw new TypeError(`In ${period}, scenarios must keep low ≤ base ≤ high in their supplied order; do not reorder or change values`);
    }
  });
  return {
    ...presentationText(v),
    categories,
    values,
    valueLabel,
    forecastLabel,
    scenarios,
    ...units(v),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutForecast(parameters, measureText, options, localize);
  return {
    body: React.createElement(ForecastBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
