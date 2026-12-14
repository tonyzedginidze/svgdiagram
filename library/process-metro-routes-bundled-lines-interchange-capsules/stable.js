import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { MetroBody, drawableTopology, layoutMetro, metroTopology } from "./process-metro-routes-bundled-lines-interchange-capsules.jsx";

export const id = "process-metro-routes-bundled-lines-interchange-capsules";

const LIMITS = Object.freeze({ routes: [2, 4], stations: [3, 6], uniqueStations: 14, routeName: 24, stationName: 28 });
// The row pitch validation tests routes at; layout only grows it, which keeps the same bends.
const NOMINAL_ROW = 52;

export const systemInstruction = `Show two to four named routes as lines on a metro map, running left to right through their ordered stations. Where routes share a station they meet at one interchange and run side by side, then part again, so the reader sees which steps several paths have in common and where each path is its own. Suits learning or career paths that share core modules, onboarding tracks for different roles, product workstreams converging on shared releases, or customer journeys by segment that share touchpoints.
Give two to four routes, each with a short name (1–24 characters) and three to six stations in order. A station shared by several routes is written exactly the same in each of them, and every route passes the stations it shares with another route in the same order. At least one station is shared, and at most fourteen different stations appear in total. Station names contain 1–28 characters. The layout may place routes in a different top-to-bottom order to keep lines from crossing. Stations show order only, not dates, durations or distances; never invent them.
${presentationInstruction("that names the set of paths")}`;

const stationName = { type: "string", minLength: 1, maxLength: LIMITS.stationName };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    routes: {
      type: "array",
      minItems: LIMITS.routes[0],
      maxItems: LIMITS.routes[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.routeName },
          stations: { type: "array", minItems: LIMITS.stations[0], maxItems: LIMITS.stations[1], items: stationName },
        },
        required: ["name", "stations"],
      },
    },
  },
  required: ["routes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validRoute(route, index) {
  const field = `routes[${index}]`;
  requireObject(route, field);
  requireKnownFields(route, field, responseSchema.properties.routes.items.properties);
  const name = requiredText(route.name, `${field}.name`, { max: LIMITS.routeName });
  requireList(route.stations, `${field}.stations`, { min: LIMITS.stations[0], max: LIMITS.stations[1], noun: "stations" });
  const stations = route.stations.map((station, stationIndex) => requiredExactText(station, `${field}.stations[${stationIndex}]`, { max: LIMITS.stationName }));
  if (new Set(stations).size !== stations.length) throw new TypeError(`${field}.stations must not visit a station twice`);
  return { name, stations };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.routes, "routes", { min: LIMITS.routes[0], max: LIMITS.routes[1], noun: "routes" });
  const routes = value.routes.map(validRoute);
  requireDistinctText(routes.map((route) => route.name), "routes[].name");
  const topology = metroTopology(routes);
  if (topology.stations.length > LIMITS.uniqueStations) throw new TypeError(`The routes name ${topology.stations.length} different stations; at most ${LIMITS.uniqueStations} fit`);
  if (!topology.stations.some((station) => station.routes.length > 1)) throw new TypeError("At least one station must be shared by two or more routes, written exactly the same in each");
  if (!drawableTopology(routes, NOMINAL_ROW)) throw new TypeError("The routes cannot be drawn without crossing or running through each other's stations in any top-to-bottom order; use fewer shared stations, or fewer routes");
  return { ...presentationText(value), routes };
}

export function render({ title, subtext, routes }, { measureText, options }) {
  const layout = layoutMetro({ routes }, measureText, options);
  return { body: React.createElement(MetroBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
