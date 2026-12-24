import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText,
} from "svgdiagram-ai/kit";
import { StationTravelerRoutesBody, layoutStationTravelerRoutes } from "./process-station-traveler-routes.jsx";

export const id = "process-station-traveler-routes";
export const systemInstruction = `Provide four to six distinct named stations in the chosen row order and exactly two differently named routes. For each route provide four to seven ordered stops as exact station names. Preserve repeated and consecutive visits. Equal horizontal steps mean visit order only. Do not infer a duration, physical distance, purpose of the repeat, or outcome. ${presentationInstruction("that names the two station travelers")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stations: {
      "type": "array",
      "minItems": 4,
      "maxItems": 6,
      "items": {
        "type": "string",
        "minLength": 1,
        "maxLength": 21
      }
    },
    routes: {
      "type": "array",
      "minItems": 2,
      "maxItems": 2,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "stops": {
            "type": "array",
            "minItems": 4,
            "maxItems": 7,
            "items": {
              "type": "string",
              "minLength": 1,
              "maxLength": 21
            }
          }
        },
        "required": [
          "name",
          "stops"
        ]
      }
    },
  },
  required: ["stations","routes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const name = (value, field) => requiredExactText(value, field, {max: fields.stations.items.maxLength});
  const stations = requireList(input.stations, "stations", {min:4,max:6,noun:"station names"}).map((value,i) => name(value, "stations["+i+"]"));
  requireDistinctText(stations, "station names");
  const routes = requireList(input.routes, "routes", {min:2,max:2,noun:"routes"}).map((route,i) => {
    const field = "routes[" + i + "]";
    requireKnownFields(route, field, fields.routes.items.properties);
    const stops = requireList(route.stops, field+".stops", {min:4,max:7,noun:"stops"}).map((value,j) => {
      const station = name(value, field+".stops["+j+"]");
      if (!stations.includes(station)) throw new TypeError(field+".stops["+j+"] must name an exact supplied station");
      return station;
    });
    return {name:name(route.name,field+".name"),stops};
  });
  requireDistinctText(routes.map(({name})=>name),"route names");
  return {...presentationText(input), stations, routes};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStationTravelerRoutes(parameters, measureText, options, localize);
  return { body: React.createElement(StationTravelerRoutesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
