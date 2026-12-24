import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ReleaseBurndownBody, layoutReleaseBurndown } from "./chart-release-burndown-hanging-scope-blocks.jsx";

export const id = "chart-release-burndown-hanging-scope-blocks";

const LIMITS = Object.freeze({ periods: { min: 3, max: 7 }, label: 10, heading: 18, suffix: 8, amount: 99999 });
const HEADINGS = Object.freeze(["openingLabel", "doneLabel", "introducedLabel", "remainingLabel", "projectionLabel"]);

export const systemInstruction = `Show a release burndown that separates finishing work from growing scope: one projected column per period of work stands across a thin baseline deck, its part above the deck the originally planned work still open and its part hanging below the deck the work added since; the work finished during each period is lifted off the top as a dashed ghost, the scope added during each period lowers the column's bottom, and straight trend lines fitted through the column tops and bottoms meet where the release is projected to finish. Use for agile release burndowns in story points, project hours remaining against changing requirements, migration items left while new systems keep arriving, or audit findings closed while new ones are raised.
Give total, a whole number from 1 to ${LIMITS.amount}: the planned work at the start, before the first period. Give ${LIMITS.periods.min} to ${LIMITS.periods.max} periods in time order, oldest first, each with a distinct label of 1–${LIMITS.label} characters (such as S1 or Sprint 4), completed, the whole amount of work finished during that period, and added, the whole amount of work added to the scope during that period (0 when none); both 0 to ${LIMITS.amount}. Work finished up to any period can never exceed the total plus the work added so far. Optional suffix of 1–${LIMITS.suffix} characters is the supplied unit, such as pts or hours.
Give openingLabel, 1–${LIMITS.heading} characters, naming the starting column (such as Plan or Start); doneLabel naming the work finished in a period (such as Done in sprint); introducedLabel naming the added scope (such as Scope added); remainingLabel naming the work still open after a period (such as Left after sprint); and projectionLabel naming where the trends meet (such as Projected finish); each 1–${LIMITS.heading} characters. Copy amounts exactly; never invent completed or added work, periods or a total that the request does not give. ${presentationInstruction("that names the release or project")}`;

const periodProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  completed: { type: "integer", minimum: 0, maximum: LIMITS.amount },
  added: { type: "integer", minimum: 0, maximum: LIMITS.amount },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    total: { type: "integer", minimum: 1, maximum: LIMITS.amount },
    ...Object.fromEntries(HEADINGS.map((field) => [field, { type: "string", minLength: 1, maxLength: LIMITS.heading }])),
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: { type: "object", additionalProperties: false, properties: periodProperties, required: ["label", "completed", "added"] },
    },
  },
  required: ["total", ...HEADINGS, "periods"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPeriod(period, index) {
  const path = `periods[${index}]`;
  requireObject(period, path);
  requireKnownFields(period, path, periodProperties);
  return {
    label: requiredText(period.label, `${path}.label`, { max: LIMITS.label }),
    completed: requiredNumber(period.completed, `${path}.completed`, { min: 0, max: LIMITS.amount, integer: true }),
    added: requiredNumber(period.added, `${path}.added`, { min: 0, max: LIMITS.amount, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const total = requiredNumber(value.total, "total", { min: 1, max: LIMITS.amount, integer: true });
  const headings = Object.fromEntries(HEADINGS.map((field) => [field, requiredText(value[field], field, { max: LIMITS.heading })]));
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map(validPeriod);
  requireDistinctText(periods.map((period) => period.label), "periods label");
  let open = total;
  periods.forEach((period, index) => {
    open += period.added - period.completed;
    if (open < 0) throw new TypeError(`periods[${index}].completed brings the work finished past the total plus the scope added so far`);
  });
  return { ...presentationText(value), ...(suffix !== undefined && { suffix }), total, ...headings, periods };
}

export function render({ title, subtext, ...burndown }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutReleaseBurndown(burndown, measureText, options, localize);
  return { body: React.createElement(ReleaseBurndownBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
