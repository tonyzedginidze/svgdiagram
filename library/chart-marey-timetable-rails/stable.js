import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MareyTimetableBody, layoutMareyTimetable } from "./chart-marey-timetable-rails.jsx";

export const id = "chart-marey-timetable-rails";

// Counts and lengths the rails and wires draw cleanly; span is the longest clock window in minutes, and gapShare the
// smallest station gap as a share of the whole route, so neighbouring rails never touch.
const LIMITS = Object.freeze({ stations: { min: 4, max: 6 }, services: { min: 3, max: 7 }, station: 18, service: 8, unit: 8, distance: 100000, span: 150, gapShare: 1 / 8 });
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const systemInstruction = `Show runs that pass the same ordered stations on one clock as a Marey timetable: stations as rails at their true distances down the page, clock time across, and each run a wire that lies flat along a station while it stands there and slopes between stations, so flat runs are waits and crossings are overtakes. Use for train or bus timetables, linehaul trucks through hubs, ships through ports or locks, parcels through sort centres, or batches through production stations.
Give distanceUnit, the unit of the station distances in 1 to ${LIMITS.unit} characters (km, mi, m). Give ${LIMITS.stations.min} to ${LIMITS.stations.max} stations in route order, each with a distinct name of 1 to ${LIMITS.station} characters and value, its supplied distance along the route from 0 to ${LIMITS.distance}, strictly increasing; every gap between neighbouring stations must be at least one eighth of the distance from the first station to the last.
Give ${LIMITS.services.min} to ${LIMITS.services.max} services, each with a distinct short name of 1 to ${LIMITS.service} characters (a train number or route code) and stops, exactly one entry per station in station order. Each stop is a 24-hour clock time HH:MM when the run does not stand at that station (its departure at the first station, its arrival at the last, or the time it passes), or HH:MM-HH:MM for its arrival and departure when it stands there. Times strictly increase from one station to the next and stay within one day, and every service fits within ${LIMITS.span} minutes from the earliest time to the latest. Use only supplied distances and times; never invent stations, runs, waits or times.
${presentationInstruction("that names the route and the runs it compares")}`;

const serviceProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.service },
  stops: { type: "array", minItems: LIMITS.stations.min, maxItems: LIMITS.stations.max, items: { type: "string", minLength: 5, maxLength: 11 }, description: "One entry per station in station order: HH:MM, or HH:MM-HH:MM when the run stands there." },
};
const stationProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.station },
  value: { type: "number", minimum: 0, maximum: LIMITS.distance, description: "Supplied distance along the route, in distanceUnit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    distanceUnit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    stations: { type: "array", minItems: LIMITS.stations.min, maxItems: LIMITS.stations.max, items: { type: "object", additionalProperties: false, properties: stationProperties, required: ["name", "value"] } },
    services: { type: "array", minItems: LIMITS.services.min, maxItems: LIMITS.services.max, items: { type: "object", additionalProperties: false, properties: serviceProperties, required: ["name", "stops"] } },
  },
  required: ["distanceUnit", "stations", "services"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function clockMinutes(text, field) {
  const match = CLOCK.exec(text);
  if (!match) throw new TypeError(`${field} must be a 24-hour time HH:MM`);
  return Number(match[1]) * 60 + Number(match[2]);
}

function validStop(stop, field) {
  const text = requiredText(stop, field, { max: serviceProperties.stops.items.maxLength });
  if (text !== stop) throw new TypeError(`${field} must not carry surrounding spaces`);
  const parts = text.split("-");
  if (parts.length > 2) throw new TypeError(`${field} must be HH:MM or HH:MM-HH:MM`);
  const [arrival, departure = arrival] = parts.map((part, at) => clockMinutes(part, `${field} ${at ? "departure" : "arrival"}`));
  if (departure < arrival) throw new TypeError(`${field} departure must not be before its arrival`);
  return text;
}

function validService(entry, index, stationCount) {
  const path = `services[${index}]`;
  requireKnownFields(entry, path, serviceProperties);
  const stops = requireList(entry.stops, `${path}.stops`, { min: stationCount, max: stationCount, noun: "stops, one per station" }).map((stop, at) => validStop(stop, `${path}.stops[${at}]`));
  stops.forEach((stop, at) => {
    if (!at) return;
    const previous = stops[at - 1].split("-").at(-1), arrival = stop.split("-")[0];
    if (clockMinutes(arrival, "") <= clockMinutes(previous, "")) throw new TypeError(`${path}.stops[${at}] must be later than the run's time at the station before`);
  });
  return { name: requiredText(entry.name, `${path}.name`, { max: LIMITS.service }), stops };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stations = requireList(value.stations, "stations", { ...LIMITS.stations, noun: "stations" }).map((entry, index) => {
    const path = `stations[${index}]`;
    requireKnownFields(entry, path, stationProperties);
    return { name: requiredText(entry.name, `${path}.name`, { max: LIMITS.station }), value: requiredNumber(entry.value, `${path}.value`, { min: 0, max: LIMITS.distance }) };
  });
  requireDistinctText(stations.map((station) => station.name), "station names");
  const route = stations.at(-1).value - stations[0].value;
  stations.forEach((station, at) => {
    if (at && station.value <= stations[at - 1].value) throw new TypeError(`stations[${at}].value must be greater than the station before`);
    if (at && station.value - stations[at - 1].value < route * LIMITS.gapShare) throw new TypeError(`stations[${at}] must be at least one eighth of the route beyond the station before`);
  });
  const services = requireList(value.services, "services", { ...LIMITS.services, noun: "services" }).map((entry, index) => validService(entry, index, stations.length));
  requireDistinctText(services.map((service) => service.name), "service names");
  const times = services.flatMap((service) => service.stops.flatMap((stop) => stop.split("-").map((part) => clockMinutes(part, ""))));
  if (Math.max(...times) - Math.min(...times) > LIMITS.span) throw new TypeError(`All services must fit within ${LIMITS.span} minutes from the earliest time to the latest`);
  return {
    ...presentationText(value),
    distanceUnit: requiredText(value.distanceUnit, "distanceUnit", { max: LIMITS.unit }),
    stations,
    services,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMareyTimetable(parameters, measureText, options, localize);
  return { body: React.createElement(MareyTimetableBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
