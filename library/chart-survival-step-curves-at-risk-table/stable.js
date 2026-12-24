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
  requiredExactText,
  requiredNumber,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { layoutSurvival, SurvivalBody } from "./chart-survival-step-curves-at-risk-table.jsx";

export const id = "chart-survival-step-curves-at-risk-table";

const LIMITS = Object.freeze({ groups: [2, 4], observations: [2, 120], perGroup: 40, times: [3, 8], name: 20, timeUnit: 16, valueLabel: 24, countLabel: 16 });

export const systemInstruction = `Show how long ${LIMITS.groups[0]}–${LIMITS.groups[1]} groups that started together stay without an event, as Kaplan-Meier survival step curves derived from supplied counts, with derived 95% confidence bands, censoring ticks, median drop lines and an at-risk table under the shared time axis. It suits subscription or customer retention by plan, employee tenure by hiring channel, equipment time to first failure by supplier, program or patient survival by arm, and loan time to default by cohort. timeUnit (up to ${LIMITS.timeUnit} characters) names the time axis unit, such as Months or Weeks. valueLabel (up to ${LIMITS.valueLabel}) names what the survival share means, such as Still subscribed. countLabel (up to ${LIMITS.countLabel}) heads the at-risk table, such as At risk or Still active. atRiskTimes holds ${LIMITS.times[0]}–${LIMITS.times[1]} strictly increasing times in timeUnit, starting at 0 and ending at or after the last observation time; the time axis is ticked and the at-risk counts are tabulated at them. groups holds the groups in the request's order, each with a distinct name up to ${LIMITS.name} characters and count, the whole number of members at time 0. observations holds ${LIMITS.observations[0]}–${LIMITS.observations[1]} rows, at most ${LIMITS.perGroup} per group, each naming its group exactly, a time greater than 0, eventCount (members with the event at that time) and censored (members whose observation ended at that time without the event, such as still active at the data cut); each group's rows are in increasing time with one row per time, and every row has at least one event or censored member. Across a group's rows, eventCount plus censored adds up exactly to its count, so every member is accounted for. Survival, bands, medians and at-risk counts are derived; never supply or invent percentages or counts. Every number comes from the request. ${presentationInstruction("that names the survival comparison")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const wholeSchema = (minimum) => ({ type: "integer", minimum });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    timeUnit: textSchema(LIMITS.timeUnit),
    valueLabel: textSchema(LIMITS.valueLabel),
    countLabel: textSchema(LIMITS.countLabel),
    atRiskTimes: { type: "array", items: { type: "number", minimum: 0 }, minItems: LIMITS.times[0], maxItems: LIMITS.times[1] },
    groups: {
      type: "array",
      items: {
        type: "object",
        properties: { name: textSchema(LIMITS.name), count: wholeSchema(1) },
        required: ["name", "count"],
      },
      minItems: LIMITS.groups[0],
      maxItems: LIMITS.groups[1],
    },
    observations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          group: textSchema(LIMITS.name),
          time: { type: "number", exclusiveMinimum: 0 },
          eventCount: wholeSchema(0),
          censored: wholeSchema(0),
        },
        required: ["group", "time", "eventCount", "censored"],
      },
      minItems: LIMITS.observations[0],
      maxItems: LIMITS.observations[1],
    },
  },
  required: ["timeUnit", "valueLabel", "countLabel", "atRiskTimes", "groups", "observations"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validTimes(value) {
  requireList(value, "atRiskTimes", { min: LIMITS.times[0], max: LIMITS.times[1], noun: "checkpoint times" });
  const times = value.map((time, index) => requiredNumber(time, `atRiskTimes[${index}]`, { min: 0 }));
  if (times[0] !== 0) throw new TypeError("atRiskTimes must start at 0, when every group is complete");
  times.slice(1).forEach((time, index) => {
    if (!(time > times[index])) throw new TypeError(`atRiskTimes must strictly increase; ${time} follows ${times[index]}`);
  });
  return times;
}

function validGroups(value) {
  requireList(value, "groups", { min: LIMITS.groups[0], max: LIMITS.groups[1], noun: "groups" });
  const groups = value.map((group, index) => {
    requireObject(group, `groups[${index}]`);
    return {
      name: requiredExactText(group.name, `groups[${index}].name`, { max: LIMITS.name }),
      count: requiredNumber(group.count, `groups[${index}].count`, { min: 1, integer: true }),
    };
  });
  requireDistinctText(groups.map((group) => group.name), "groups[].name");
  return groups;
}

function validObservations(value, groups, lastTime) {
  requireList(value, "observations", { min: LIMITS.observations[0], max: LIMITS.observations[1], noun: "observation rows" });
  const ledger = new Map(groups.map((group) => [group.name, { atRisk: group.count, time: 0, rows: 0 }]));
  const observations = value.map((row, index) => {
    const field = `observations[${index}]`;
    requireObject(row, field);
    const group = requiredExactText(row.group, `${field}.group`, { max: LIMITS.name });
    const entry = ledger.get(group);
    if (!entry) throw new TypeError(`${field}.group "${group}" must exactly name one of groups[].name`);
    const time = requiredNumber(row.time, `${field}.time`, { min: 0, max: lastTime });
    if (!(time > entry.time)) throw new TypeError(`${field}.time must be greater than 0 and than ${group}'s previous row time ${entry.time}; list each group's rows in increasing time, one row per time`);
    const eventCount = requiredNumber(row.eventCount, `${field}.eventCount`, { min: 0, integer: true });
    const censored = requiredNumber(row.censored, `${field}.censored`, { min: 0, integer: true });
    if (eventCount + censored === 0) throw new TypeError(`${field} must have at least one event or censored member`);
    if (eventCount + censored > entry.atRisk) {
      throw new TypeError(`${field} removes ${eventCount + censored} members of ${group}, but only ${entry.atRisk} remain at time ${time}`);
    }
    entry.time = time;
    entry.atRisk -= eventCount + censored;
    entry.rows += 1;
    if (entry.rows > LIMITS.perGroup) throw new TypeError(`${group} must have at most ${LIMITS.perGroup} observation rows`);
    return { group, time, eventCount, censored };
  });
  for (const [name, entry] of ledger) {
    if (!entry.rows) throw new TypeError(`observations must include at least one row for ${name}`);
    if (entry.atRisk) throw new TypeError(`${name}'s eventCount plus censored must add up to its count; ${entry.atRisk} members are unaccounted for`);
  }
  return observations;
}

export function validate(v) {
  requireObject(v, "parameters");
  const timeUnit = requiredText(v.timeUnit, "timeUnit", { max: LIMITS.timeUnit }),
    valueLabel = requiredText(v.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    countLabel = requiredText(v.countLabel, "countLabel", { max: LIMITS.countLabel });
  const atRiskTimes = validTimes(v.atRiskTimes);
  const groups = validGroups(v.groups);
  const observations = validObservations(v.observations, groups, atRiskTimes.at(-1));
  return { ...presentationText(v), timeUnit, valueLabel, countLabel, atRiskTimes, groups, observations };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSurvival(parameters, measureText, options, localize);
  return {
    body: React.createElement(SurvivalBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
