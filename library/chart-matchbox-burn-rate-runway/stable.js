import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredNumber, requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { MATCH_COUNT, MatchboxBody, TIME_UNITS, checkMatchCounts, layoutMatchbox } from "./chart-matchbox-burn-rate-runway.jsx";

export const id = "chart-matchbox-burn-rate-runway";

const LIMITS = Object.freeze({ periods: { min: 2, max: 8 }, period: 10, capacityLabel: 24, heading: 16, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one finite amount being spent period by period as an open box of matches, where each match stands for one equal unit of the amount: matches already spent lie burnt in front of the box, grouped by the period they were spent in, and the matches still in the tray are what is left. The diagram derives the remaining amount and the runway, the remaining amount divided by the latest period's spend. It suits a startup's cash runway, a project's contingency budget, a team's yearly training days, a grant's funding or a stock of licences.
Give capacityLabel (1–${LIMITS.capacityLabel} characters) naming the starting amount, and capacity, that amount as a number above zero. Give unitValue, the amount one match stands for: capacity and every spent amount must be whole multiples of it, and capacity must be ${MATCH_COUNT.min} to ${MATCH_COUNT.max} matches. Give optional prefix (1–${LIMITS.prefix} characters, a currency marker) and optional suffix (1–${LIMITS.suffix} characters, the unit or magnitude) only when the request states them. Give periods, ${LIMITS.periods.min} to ${LIMITS.periods.max} distinct period labels (1–${LIMITS.period} characters each) in time order, and values, the amount spent in each period in the same order (zero or more; the latest above zero), together no more than capacity. Give timeUnit, the length of one period: ${TIME_UNITS.join(", ")}. Give valueLabel and remainingLabel (1–${LIMITS.heading} characters each) naming the spent and the remaining amount, such as Burned and Left in the box, and depletionLabel (1–${LIMITS.heading} characters) naming the derived time left, such as Runway. Never add the remaining amount or the runway yourself, and never invent amounts: every number comes from the request. ${presentationInstruction("that names the amount being spent")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.capacityLabel },
    capacity: { type: "number", exclusiveMinimum: 0 },
    unitValue: { type: "number", exclusiveMinimum: 0 },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "string", minLength: 1, maxLength: LIMITS.period } },
    values: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "number", minimum: 0 } },
    timeUnit: { type: "string", enum: TIME_UNITS },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    depletionLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
  },
  required: ["capacityLabel", "capacity", "unitValue", "periods", "values", "timeUnit", "valueLabel", "remainingLabel", "depletionLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function positive(value, field) {
  const number = requiredNumber(value, field);
  if (number <= 0) throw new TypeError(`${field} must be a finite number above zero`);
  return number;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const capacity = positive(value.capacity, "capacity"), unitValue = positive(value.unitValue, "unitValue");
  const periods = validPeriods(value.periods, { min: LIMITS.periods.min, max: LIMITS.periods.max, maxLength: LIMITS.period });
  requireDistinctText(periods, "periods");
  requireList(value.values, "values", { min: periods.length, max: periods.length, noun: "values, one per period" });
  const values = value.values.map((amount, index) => requiredNumber(amount, `values[${index}]`, { min: 0 }));
  checkMatchCounts({ capacity, unitValue, values });
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, remainingLabel], "valueLabel and remainingLabel");
  const result = {
    ...presentationText(value),
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel }),
    capacity, unitValue, periods, values,
    timeUnit: requireChoice(value.timeUnit, "timeUnit", TIME_UNITS),
    valueLabel, remainingLabel,
    depletionLabel: requiredText(value.depletionLabel, "depletionLabel", { max: LIMITS.heading }),
  };
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) result[key] = text;
  }
  return result;
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMatchbox(parameters, measureText, options, localize);
  return { body: React.createElement(MatchboxBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
