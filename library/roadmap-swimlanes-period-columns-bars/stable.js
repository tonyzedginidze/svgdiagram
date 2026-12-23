import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requirePeriodSpan,
  requiredIcon, requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { SwimlanesBody, layoutSwimlanes } from "./roadmap-swimlanes-period-columns-bars.jsx";

export const id = "roadmap-swimlanes-period-columns-bars";

export const systemInstruction = `Show a swimlane roadmap: work for two to four teams, products, or themes laid out across two to six periods, such as a quarterly product roadmap by team, a yearly plan by workstream, or a release plan by platform. Use only supplied scheduling information; do not invent dates for undated work.
Always fill periods with the columns in order: short labels of one kind (quarters such as Q1 2026, months, halves such as H2 2026, or years), from the first period any initiative covers to the last, with no gaps. Give laneLabel up to 16 characters naming what the lanes are in the request's own terms and language (such as Team, Theme, or Product), and give each lane a short name and one icon id. Give two to sixteen initiatives; each names its lane exactly as in lanes, with one to six initiatives per lane, has a short title, and a start and end written exactly as one of the periods (an initiative within one period starts and ends in it). Both endpoints are inclusive. Columns represent equal-width periods, not exact elapsed-day durations; touching or overlapping initiatives stack into separate tracks in their lane. Period labels and lane names must be unique. Take every time from the request; never invent or stretch them. ${presentationInstruction("that names the roadmap")}
Icons: use a Tabler icon that fits the lane (such as tabler:device-mobile, tabler:server, tabler:palette, tabler:shield, tabler:chart-line). When a lane is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:slack, thesvg-color:stripe).`;

const LIMITS = Object.freeze({ periods: { min: 2, max: 6 }, period: 12, lanes: { min: 2, max: 4 }, lane: 24, laneLabel: 16, initiatives: { min: 2, max: 16 }, perLane: 6, title: 32 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    laneLabel: { type: "string", maxLength: LIMITS.laneLabel },
    lanes: {
      type: "array",
      minItems: LIMITS.lanes.min,
      maxItems: LIMITS.lanes.max,
      items: {
        type: "object",
        properties: { name: { type: "string", maxLength: LIMITS.lane }, icon: { type: "string", maxLength: 64 } },
        required: ["name", "icon"],
      },
    },
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: { type: "string", maxLength: LIMITS.period },
    },
    initiatives: {
      type: "array",
      minItems: LIMITS.initiatives.min,
      maxItems: LIMITS.initiatives.max,
      items: {
        type: "object",
        properties: {
          lane: { type: "string", maxLength: LIMITS.lane },
          title: { type: "string", maxLength: LIMITS.title },
          start: { type: "string", maxLength: LIMITS.period },
          end: { type: "string", maxLength: LIMITS.period },
        },
        required: ["lane", "title", "start", "end"],
      },
    },
  },
  required: ["laneLabel", "lanes", "periods", "initiatives"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function uniqueLabels(labels, field) {
  if (new Set(labels).size !== labels.length) throw new TypeError(`${field} must not repeat a name`);
  return labels;
}

function validLane(lane, index) {
  const field = `lanes[${index}]`;
  requireObject(lane, field);
  return { name: requiredText(lane.name, `${field}.name`, { max: LIMITS.lane }), icon: requiredIcon(lane.icon, `${field}.icon`) };
}

function validInitiative(initiative, index, { periods, laneNames }) {
  const field = `initiatives[${index}]`;
  requireObject(initiative, field);
  const valid = {
    lane: requiredText(initiative.lane, `${field}.lane`, { max: LIMITS.lane }),
    title: requiredText(initiative.title, `${field}.title`, { max: LIMITS.title }),
    start: requiredText(initiative.start, `${field}.start`, { max: LIMITS.period }),
    end: requiredText(initiative.end, `${field}.end`, { max: LIMITS.period }),
  };
  if (!laneNames.includes(valid.lane)) throw new TypeError(`${field}.lane must be one of the lanes (${laneNames.join(", ")})`);
  requirePeriodSpan(periods, valid, field);
  return valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  const periods = validPeriods(value.periods, { ...LIMITS.periods, maxLength: LIMITS.period });
  requireList(value.lanes, "lanes", { ...LIMITS.lanes, noun: "lanes" });
  const lanes = value.lanes.map(validLane);
  const laneNames = uniqueLabels(lanes.map((lane) => lane.name), "lanes");
  requireList(value.initiatives, "initiatives", { ...LIMITS.initiatives, noun: "initiatives" });
  const initiatives = value.initiatives.map((initiative, index) => validInitiative(initiative, index, { periods, laneNames }));
  for (const name of laneNames) {
    requireList(initiatives.filter((initiative) => initiative.lane === name), `initiatives in lane ${name}`, { min: 1, max: LIMITS.perLane, noun: "initiatives" });
  }
  return { ...presentationText(value), periods, laneLabel: requiredText(value.laneLabel, "laneLabel", { max: LIMITS.laneLabel }), lanes, initiatives };
}

export function render({ title, subtext, periods, laneLabel, lanes, initiatives }, { measureText, options, label }) {
  const layout = layoutSwimlanes({ laneLabel, lanes, periods, initiatives }, measureText, options, label);
  return {
    body: React.createElement(SwimlanesBody, { lanes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
