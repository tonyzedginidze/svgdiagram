import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TeamHoursMapBody, layoutTeamHoursMap } from "./map-team-hours-utc-overlap.jsx";

export const id = "map-team-hours-utc-overlap";
export const systemInstruction = `Show where teams work and when every site is staffed in a shared UTC day. It suits working windows for distributed teams, coordination or support. Give 2–5 sites with distinct labels up to 21 characters, supplied latitude (-85 to 85) and longitude (-180 to 180), UTC offsetMinutes from -720 to 840, and local startMinute from 0 to 1439 and endMinute from 0 to 1440. Local endpoints are minutes from midnight, and an earlier end denotes a window crossing midnight. Use 0 to 1440 for a full day and distinct endpoints for every partial day. Give actual offsets for the intended date, including daylight changes already resolved. Never invent coordinates, offsets, or working hours. ${presentationInstruction("that names the teams or locations")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sites: {
      "type": "array",
      "minItems": 2,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "latitude": {
            "type": "number",
            "minimum": -85,
            "maximum": 85
          },
          "longitude": {
            "type": "number",
            "minimum": -180,
            "maximum": 180
          },
          "offsetMinutes": {
            "type": "integer",
            "minimum": -720,
            "maximum": 840
          },
          "startMinute": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1439
          },
          "endMinute": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1440
          }
        },
        "required": [
          "label",
          "latitude",
          "longitude",
          "offsetMinutes",
          "startMinute",
          "endMinute"
        ]
      }
    },
  },
  required: ["sites"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const schema = fields.sites.items.properties;
  const sites = requireList(input.sites, "sites", { min: fields.sites.minItems, max: fields.sites.maxItems }).map((entry, i) => {
    const field = "sites[" + i + "]";
    requireKnownFields(entry, field, schema);
    const numbers = Object.fromEntries(["latitude", "longitude", "offsetMinutes", "startMinute", "endMinute"].map((key) => [
      key, requiredNumber(entry[key], field + "." + key, { min: schema[key].minimum, max: schema[key].maximum, integer: key.endsWith("Minutes") || key.endsWith("Minute") }),
    ]));
    if (numbers.startMinute === numbers.endMinute) throw new TypeError(field + " needs an unambiguous working window");
    return { label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }), ...numbers };
  });
  requireDistinctText(sites.map(({ label }) => label), "site labels");
  return { ...presentationText(input), sites };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTeamHoursMap(parameters, measureText, options, localize);
  return { body: React.createElement(TeamHoursMapBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
