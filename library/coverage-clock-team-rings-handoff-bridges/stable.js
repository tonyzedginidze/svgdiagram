import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireObject,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requiredNumber,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { CoverageClockBody, DAY_MINUTES, coverageOf, layoutCoverageClock } from "./coverage-clock-team-rings-handoff-bridges.jsx";

export const id = "coverage-clock-team-rings-handoff-bridges";

const LIMITS = Object.freeze({ rings: [3, 4], name: 18, timeReference: 8, label: 16, footnote: 88, offset: [-720, 840], offsetStep: 15 });
const TIME_PATTERN = "^(?:[01]\\d|2[0-3]):[0-5]\\d$";

export const systemInstruction = `Show who covers each hour of a repeating 24-hour day as a clock dial in one reference time zone, with a concentric ring per team: follow-the-sun support sites, on-call rotations, factory or hospital shifts, broadcast rosters. timeReference, up to ${LIMITS.timeReference} characters, names the reference zone every time is given in, such as UTC. overlapLabel, up to ${LIMITS.label} characters, names a window when two teams are on together, such as Handoff; gapLabel, up to ${LIMITS.label} characters, names hours no team covers, such as No coverage. footnote, up to ${LIMITS.footnote} characters, says that the shaded part of each track is 22:00 to 06:00 at that team's location and that each cell is one hour. Give ${LIMITS.rings[0]} to ${LIMITS.rings[1]} rings in the order the teams start through the day, each with a distinct name up to ${LIMITS.name} characters, start and end as exact HH:MM in the reference zone from 00:00 to 23:59 (an end at or before the start runs past midnight; start and end must differ), and offset, the whole minutes that team's local clock is ahead of the reference zone (negative when behind, in steps of ${LIMITS.offsetStep}, 0 for teams in the reference zone). At most two teams may be on at the same moment, any two teams may share only one window, and every team needs some time it covers alone. The diagram derives local hours, the length of every shared window and every uncovered stretch. Never invent times or offsets: every one comes from the request. ${presentationInstruction("that names the covered day")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const time = { type: "string", pattern: TIME_PATTERN };
const RING = { name: text(LIMITS.name), start: time, end: time, offset: { type: "integer", minimum: LIMITS.offset[0], maximum: LIMITS.offset[1] } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    timeReference: text(LIMITS.timeReference),
    overlapLabel: text(LIMITS.label),
    gapLabel: text(LIMITS.label),
    footnote: text(LIMITS.footnote),
    rings: { type: "array", minItems: LIMITS.rings[0], maxItems: LIMITS.rings[1], items: { type: "object", additionalProperties: false, properties: RING, required: ["name", "start", "end", "offset"] } },
  },
  required: ["timeReference", "overlapLabel", "gapLabel", "footnote", "rings"],
};

function requiredTime(value, field) {
  const exact = requiredExactText(value, field, { min: 5, max: 5 });
  if (!new RegExp(TIME_PATTERN).test(exact)) throw new TypeError(`${field} must be an exact HH:MM time from 00:00 to 23:59`);
  return exact;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rings = requireList(value.rings, "rings", { min: LIMITS.rings[0], max: LIMITS.rings[1], noun: "rings" }).map((ring, i) => {
    requireKnownFields(ring, `rings[${i}]`, RING);
    const start = requiredTime(ring.start, `rings[${i}].start`);
    const end = requiredTime(ring.end, `rings[${i}].end`);
    if (start === end) throw new TypeError(`rings[${i}] starts and ends at ${start}; start and end must differ`);
    const offset = requiredNumber(ring.offset, `rings[${i}].offset`, { min: LIMITS.offset[0], max: LIMITS.offset[1], integer: true });
    if (offset % LIMITS.offsetStep) throw new TypeError(`rings[${i}].offset must be a multiple of ${LIMITS.offsetStep} minutes`);
    return { name: requiredText(ring.name, `rings[${i}].name`, { max: LIMITS.name }), start, end, offset };
  });
  requireDistinctText(rings.map((ring) => ring.name), "ring names");
  const coverage = coverageOf(rings);
  if (coverage.most > 2) throw new TypeError("At most two rings may cover the same moment");
  coverage.solos.forEach((solo, i) => {
    if (!solo.length) throw new TypeError(`rings[${i}] has no time it covers alone`);
  });
  const pairs = new Set();
  for (const { first, second } of coverage.overlaps) {
    const pair = `${first}-${second}`;
    if (pairs.has(pair)) throw new TypeError(`rings[${first}] and rings[${second}] share two separate windows; two rings may share only one`);
    pairs.add(pair);
  }
  if (coverage.gaps.some((gap) => gap.length === DAY_MINUTES)) throw new TypeError("Rings must cover some of the day");
  return {
    ...presentationText(value),
    timeReference: requiredText(value.timeReference, "timeReference", { max: LIMITS.timeReference }),
    overlapLabel: requiredText(value.overlapLabel, "overlapLabel", { max: LIMITS.label }),
    gapLabel: requiredText(value.gapLabel, "gapLabel", { max: LIMITS.label }),
    footnote: requiredText(value.footnote, "footnote", { max: LIMITS.footnote }),
    rings,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, label: localize = englishLabels }) {
  const layout = layoutCoverageClock(parameters, measureText, localize);
  return { body: React.createElement(CoverageClockBody, { layout }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, validate, render };
