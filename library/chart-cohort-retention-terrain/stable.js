import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { RetentionTerrainBody, layoutRetentionTerrain } from "./chart-cohort-retention-terrain.jsx";

export const id = "chart-cohort-retention-terrain";

const LIMITS = Object.freeze({ periods: { min: 4, max: 9 }, cohorts: { min: 3, max: 9 }, period: 10, name: 16, heading: 12 });

export const systemInstruction = `Show how groups that started together keep their members over the periods that follow, as a projected cohort retention terrain: each cohort is one terrace of touching columns, one per period since it started, each column as tall as the share of the cohort's starting members still retained, so later periods step down and a cohort with better retention stands higher. The first cohort stands at the front and later cohorts rise behind it. It suits customer retention by signup month, employee retention by hiring class, repeat purchase by first-order week, or students continuing by intake year.
Name the periods, four to ${LIMITS.periods.max}, each 1 to ${LIMITS.period} characters (such as Month 0 or Week 3), counted from each cohort's start; labels must differ. Give three to ${LIMITS.cohorts.max} cohorts in the supplied order, oldest first; each has a distinct name of 1 to ${LIMITS.name} characters (such as Jan 2026), count, its whole number of starting members, at least 1, and values: the whole number of those members still retained at each period, from the first period on, one per period observed, never above the count. The first cohort observes every period, and each later cohort observes no more periods than the one before, because later periods have not happened yet; never add observations for them and never skip a period in the middle.
Give countLabel, 1 to ${LIMITS.heading} characters, the heading over the starting counts (such as Signups or Hires). Optionally give focus, the exact label of one period to single out across the cohorts, such as Month 3, when the request emphasizes one; it must be a period the second cohort has reached. Shares are derived from the counts and shown rounded. Never invent a starting count or a retained count, and keep every supplied number exactly.
${presentationInstruction("that names the retained population")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const COHORT_PROPERTIES = Object.freeze({
  name: text(LIMITS.name),
  count: { type: "integer", minimum: 1 },
  values: { type: "array", minItems: 1, maxItems: LIMITS.periods.max, items: { type: "integer", minimum: 0 } },
});

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: text(LIMITS.period) },
    countLabel: text(LIMITS.heading),
    focus: text(LIMITS.period),
    cohorts: {
      type: "array",
      minItems: LIMITS.cohorts.min,
      maxItems: LIMITS.cohorts.max,
      items: { type: "object", additionalProperties: false, properties: COHORT_PROPERTIES, required: ["name", "count", "values"] },
    },
  },
  required: ["periods", "countLabel", "cohorts"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Accent", optional: true },
};

function validCohort(cohort, index, periods, previous) {
  const field = `cohorts[${index}]`;
  requireObject(cohort, field);
  requireKnownFields(cohort, field, COHORT_PROPERTIES);
  const name = requiredText(cohort.name, `${field}.name`, { max: LIMITS.name });
  const count = requiredNumber(cohort.count, `${field}.count`, { min: 1, integer: true });
  const observed = index === 0 ? periods.length : previous.values.length;
  requireList(cohort.values, `${field}.values`, { min: index === 0 ? periods.length : 1, max: observed, noun: "retained counts, one per observed period" });
  const values = cohort.values.map((value, period) => requiredNumber(value, `${field}.values[${period}]`, { min: 0, max: count, integer: true }));
  return { name, count, values };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  const countLabel = requiredText(value.countLabel, "countLabel", { max: LIMITS.heading });
  requireList(value.cohorts, "cohorts", { ...LIMITS.cohorts, noun: "cohorts" });
  const cohorts = value.cohorts.reduce((list, cohort, index) => [...list, validCohort(cohort, index, periods, list[index - 1])], []);
  requireDistinctText(cohorts.map((cohort) => cohort.name), "cohorts[].name");
  const focus = value.focus === undefined ? undefined : requiredExactText(value.focus, "focus", { max: LIMITS.period });
  if (focus !== undefined) {
    const column = periods.indexOf(focus);
    if (column < 0) throw new TypeError(`focus must be one of the periods (${periods.join(", ")})`);
    if (cohorts[1].values.length <= column) throw new TypeError("focus must be a period at least two cohorts have reached");
  }
  return { ...presentationText(value), periods, countLabel, ...(focus !== undefined && { focus }), cohorts };
}

export function render({ title, subtext, ...terrain }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRetentionTerrain(terrain, measureText, options, localize);
  return { body: React.createElement(RetentionTerrainBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
