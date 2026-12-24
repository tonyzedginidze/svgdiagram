import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { CohortTriangleBody, layoutCohortTriangle } from "./heatmap-cohort-triangle-retention-shares.jsx";

export const id = "heatmap-cohort-triangle-retention-shares";

const LIMITS = Object.freeze({ periods: { min: 4, max: 12 }, cohorts: { min: 4, max: 12 }, period: 10, name: 32, heading: 16 });

export const systemInstruction = `Show how groups that started together keep their members over the periods that follow, as a cohort retention triangle: each row is a cohort, each column the number of periods since it started, and each cell the share of the cohort's starting members still retained, shaded from the lowest observed share (palest) to the highest (strongest), so shade shows size only, never good or bad. It suits customer retention by signup month, employee retention by hiring class, repeat purchase by first-order week, or students continuing by intake year.
Name the periods across the top, four to twelve, each 1 to ${LIMITS.period} characters (such as Month 0 or Week 3), counted from each cohort's start; labels must differ. Give four to twelve cohorts in the supplied order, usually oldest first; each has a distinct name of 1 to ${LIMITS.name} characters (such as Jan 2026) and its observations from the first period on, one per period observed. A younger cohort has fewer observations because later periods have not happened yet; never add observations for them and never skip a period in the middle.
When the request gives counts, give every cohort a count, its whole number of starting members, at least 1, and values: the whole number of those members still retained at each period, never above the count; give countLabel, 1 to ${LIMITS.heading} characters, the heading over the starting counts (such as Signups or Hires); and an optional averageLabel of 1 to ${LIMITS.name} characters (such as Weighted average) adds a bottom row whose shares are derived from the counts of the cohorts observed in each period. Shares are derived from the counts and shown rounded.
When the request gives only percentages, leave out every count, countLabel and averageLabel, and give values as the supplied percentage of the cohort's starting members retained at each period, 0 to 100. Never turn percentages into counts or counts into percentages, never invent a starting count, and keep every supplied number exactly, never estimating or rounding it.
${presentationInstruction("that names the retained population")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const COHORT_PROPERTIES = Object.freeze({
  name: text(LIMITS.name),
  count: { type: "integer", minimum: 1 },
  values: { type: "array", minItems: 1, maxItems: LIMITS.periods.max, items: { type: "number", minimum: 0 } },
});

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: text(LIMITS.period) },
    countLabel: text(LIMITS.heading),
    averageLabel: text(LIMITS.name),
    cohorts: {
      type: "array",
      minItems: LIMITS.cohorts.min,
      maxItems: LIMITS.cohorts.max,
      items: { type: "object", additionalProperties: false, properties: COHORT_PROPERTIES, required: ["name", "values"] },
    },
  },
  required: ["periods", "cohorts"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

// A counted cohort's values are whole retained members, up to its count; an uncounted cohort's are supplied percentages.
function validCohort(cohort, index, periods, counted) {
  const field = `cohorts[${index}]`;
  requireObject(cohort, field);
  requireKnownFields(cohort, field, COHORT_PROPERTIES);
  const name = requiredText(cohort.name, `${field}.name`, { max: LIMITS.name });
  const count = counted ? requiredNumber(cohort.count, `${field}.count`, { min: 1, integer: true }) : undefined;
  requireList(cohort.values, `${field}.values`, { min: 1, max: periods.length, noun: `${counted ? "retained counts" : "percentages"}, one per observed period` });
  const limit = counted ? { max: count, integer: true } : { max: 100 };
  const values = cohort.values.map((value, period) => requiredNumber(value, `${field}.values[${period}]`, { min: 0, ...limit }));
  return { name, ...(counted && { count }), values };
}

// A heading or average row needs the starting counts it heads or weights by; with counts, read validates it.
function countedText(value, field, counted, read) {
  if (counted) return read(value, field);
  if (value !== undefined) throw new TypeError(`${field} needs starting counts: give every cohort a count, or leave ${field} out`);
  return undefined;
}

export function validate(value) {
  requireObject(value, "parameters");
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireList(value.cohorts, "cohorts", { ...LIMITS.cohorts, noun: "cohorts" });
  value.cohorts.forEach((cohort, index) => requireObject(cohort, `cohorts[${index}]`));
  requireAllOrNone(value.cohorts, "count", "cohorts must all give a count, with retained counts as values, or none, with percentages as values");
  const counted = value.cohorts[0].count !== undefined;
  const countLabel = countedText(value.countLabel, "countLabel", counted, (text, field) => requiredText(text, field, { max: LIMITS.heading }));
  const averageLabel = countedText(value.averageLabel, "averageLabel", counted, (text, field) => optionalText(text, field, { max: LIMITS.name }));
  const cohorts = value.cohorts.map((cohort, index) => validCohort(cohort, index, periods, counted));
  requireDistinctText(cohorts.map((cohort) => cohort.name), "cohorts[].name");
  return { ...presentationText(value), periods, ...(countLabel !== undefined && { countLabel }), ...(averageLabel !== undefined && { averageLabel }), cohorts };
}

export function render({ title, subtext, ...triangle }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCohortTriangle(triangle, measureText, options, localize);
  return { body: React.createElement(CohortTriangleBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
