import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireChoice, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { DEPARTURE_STATUSES, DepartureBoardBody, layoutDepartureBoard } from "./status-split-flap-departure-board.jsx";

export const id = "status-split-flap-departure-board";

const LIMITS = Object.freeze({ entries: { min: 4, max: 10 }, date: 8, name: 16, owner: 6, delay: 8, heading: 16 });
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const systemInstruction = `Show ${LIMITS.entries.min} to ${LIMITS.entries.max} dated items as a split-flap departure board: one row per item with its planned date, name and owner spelled one character per flap, and its status on a tinted flap, under an optional clock showing the time of the snapshot. Use for status snapshots of dated items tracked like departures: a release train, project launches, product drops, migration cutovers, campaign go-lives or event schedules.
Give dateLabel, itemLabel, ownerLabel and statusLabel, 1 to ${LIMITS.heading} characters each, as the column headings in the request's terms (such as Planned, Release, Team, Status). Give the entries in the order the request lists them, usually by planned date, each with a date of 1 to ${LIMITS.date} characters as written (12 Jan, Wk 14, Q3), a name of 1 to ${LIMITS.name} characters, an owner of 1 to ${LIMITS.owner} characters (a short team or person code), and a status: onTime, boarding (launching now), departed (already shipped), delayed or cancelled. A delayed entry also gives a delay of 1 to ${LIMITS.delay} characters saying how late, as written (2 wk, 5 days); other statuses give no delay. Give asOf, the 24-hour time of the snapshot as HH:MM, only when the request supplies it. Never invent dates, delays or times.
${presentationInstruction("that names what the board tracks")}`;

const entryProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  owner: { type: "string", minLength: 1, maxLength: LIMITS.owner },
  status: { type: "string", enum: DEPARTURE_STATUSES },
  delay: { type: "string", minLength: 1, maxLength: LIMITS.delay },
};
const heading = { type: "string", minLength: 1, maxLength: LIMITS.heading };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    dateLabel: heading,
    itemLabel: heading,
    ownerLabel: heading,
    statusLabel: heading,
    asOf: { type: "string", pattern: CLOCK_TIME.source, description: "24-hour time of the snapshot, HH:MM, such as 09:40." },
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["date", "name", "owner", "status"] } },
  },
  required: ["dateLabel", "itemLabel", "ownerLabel", "statusLabel", "entries"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validEntry(entry, index) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  requiredText(entry.date, `${path}.date`, { max: LIMITS.date });
  const status = requireChoice(entry.status, `${path}.status`, DEPARTURE_STATUSES);
  if (status === "delayed" && entry.delay === undefined) throw new TypeError(`${path}.delay is required when the status is delayed`);
  if (status !== "delayed" && entry.delay !== undefined) throw new TypeError(`${path}.delay is given only when the status is delayed`);
  return {
    date: optionalTimeLabel(entry.date, `${path}.date`, { max: LIMITS.date }),
    name: requiredText(entry.name, `${path}.name`, { max: LIMITS.name }),
    owner: requiredText(entry.owner, `${path}.owner`, { max: LIMITS.owner }),
    status,
    ...(status === "delayed" && { delay: requiredText(entry.delay, `${path}.delay`, { max: LIMITS.delay }) }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const headings = Object.fromEntries(["dateLabel", "itemLabel", "ownerLabel", "statusLabel"].map((field) => [field, requiredText(value[field], field, { max: LIMITS.heading })]));
  if (value.asOf !== undefined && (typeof value.asOf !== "string" || !CLOCK_TIME.test(value.asOf))) throw new TypeError("asOf must be a 24-hour time written HH:MM, such as 09:40");
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map(validEntry);
  return { ...presentationText(value), ...headings, ...(value.asOf !== undefined && { asOf: value.asOf }), entries };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDepartureBoard(parameters, measureText, options, localize);
  return { body: React.createElement(DepartureBoardBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
