import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, calendarDay, requireDistinctText, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { VersionSupportBody, layoutVersionSupport } from "./roadmap-version-support-handoffs.jsx";

export const id = "roadmap-version-support-handoffs";
export const systemInstruction = `Show 3 to 5 distinct versions in order of release. Give labels up to 18 characters and releaseDate, fullSupportEnd and supportEnd as real YYYY-MM-DD dates, strictly increasing within each version. Full support begins on release and maintenance covers the remaining time through the exclusive support end. Calculate the simultaneous window for consecutive versions only. Do not invent dates, overlap, or support promises. ${presentationInstruction("that names the supported versions")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    versions: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "releaseDate": {
            "type": "string",
            "pattern": "^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$"
          },
          "fullSupportEnd": {
            "type": "string",
            "pattern": "^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$"
          },
          "supportEnd": {
            "type": "string",
            "pattern": "^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$"
          }
        },
        "required": [
          "label",
          "releaseDate",
          "fullSupportEnd",
          "supportEnd"
        ]
      }
    },
  },
  required: ["versions"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const schema = fields.versions.items.properties;
  const versions = requireList(input.versions, "versions", { min: fields.versions.minItems, max: fields.versions.maxItems }).map((entry, i) => {
    const field = "versions[" + i + "]";
    requireKnownFields(entry, field, schema);
    const dates = [entry.releaseDate, entry.fullSupportEnd, entry.supportEnd].map((value, fieldIndex) =>
      calendarDay(value, field + "." + ["releaseDate", "fullSupportEnd", "supportEnd"][fieldIndex]));
    if (dates[0] >= dates[1] || dates[1] >= dates[2]) throw new TypeError(field + " dates must be strictly increasing");
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      releaseDate: entry.releaseDate, fullSupportEnd: entry.fullSupportEnd, supportEnd: entry.supportEnd,
    };
  });
  if (versions.some((entry, i) => i && entry.releaseDate <= versions[i - 1].releaseDate)) throw new TypeError("Versions must be supplied in strict release order");
  requireDistinctText(versions.map(({ label }) => label), "version labels");
  return { ...presentationText(input), versions };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutVersionSupport(parameters, measureText, options, localize);
  return { body: React.createElement(VersionSupportBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
