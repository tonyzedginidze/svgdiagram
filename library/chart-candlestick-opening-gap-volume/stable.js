import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, calendarDay, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CandlestickOpeningGapVolumeBody, layoutCandlestickOpeningGapVolume } from "./chart-candlestick-opening-gap-volume.jsx";

export const id = "chart-candlestick-opening-gap-volume";
export const systemInstruction = `Compare each observed session's open, high, low and close with its traded volume and highlight the largest gap from the previous close. Use for a supplied equity, commodity or digital asset series. Provide one common priceUnit and one common traded unit, each up to 12 characters. Give 8 to 13 consecutive observed sessions in strictly increasing Gregorian YYYY-MM-DD order. Every record supplies openPrice, highPrice, lowPrice and closePrice from 0 to 10000000 and tradedUnits as a whole count from 0 to 1000000000. Each low and high must enclose both open and close. Never infer missing sessions, prices, splits, traded units, causes or investment advice. ${presentationInstruction("that names the observed market series")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    priceUnit: {"type": "string", "minLength": 1, "maxLength": 12},
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    observations: {
      "type": "array",
      "minItems": 8,
      "maxItems": 13,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "date": {
            "type": "string",
            "format": "date",
            "minLength": 10,
            "maxLength": 10
          },
          "openPrice": {
            "type": "number",
            "minimum": 0,
            "maximum": 10000000
          },
          "highPrice": {
            "type": "number",
            "minimum": 0,
            "maximum": 10000000
          },
          "lowPrice": {
            "type": "number",
            "minimum": 0,
            "maximum": 10000000
          },
          "closePrice": {
            "type": "number",
            "minimum": 0,
            "maximum": 10000000
          },
          "tradedUnits": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000000
          }
        },
        "required": [
          "date",
          "openPrice",
          "highPrice",
          "lowPrice",
          "closePrice",
          "tradedUnits"
        ]
      }
    },
  },
  required: ["priceUnit","unit","observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const priceUnit = requiredText(input.priceUnit, "priceUnit", { max: fields.priceUnit.maxLength });
  const schema = fields.observations.items.properties;
  let previous = -Infinity;
  const observations = requireList(input.observations, "observations", { min: fields.observations.minItems, max: fields.observations.maxItems, noun: "observed sessions" }).map((item, index) => {
    const field = "observations[" + index + "]";
    requireKnownFields(item, field, schema);
    const day = calendarDay(item.date, field + ".date");
    if (day <= previous) throw new TypeError("Session dates must be strictly increasing");
    previous = day;
    const quote = Object.fromEntries(Object.entries(schema).filter(([name]) => name !== "date").map(([name, bounds]) => [
      name, requiredNumber(item[name], field + "." + name, { min: bounds.minimum, max: bounds.maximum, integer: bounds.type === "integer" }),
    ]));
    if (quote.lowPrice > Math.min(quote.openPrice, quote.closePrice) || quote.highPrice < Math.max(quote.openPrice, quote.closePrice)) {
      throw new TypeError(field + " low and high must enclose its open and close");
    }
    return { date: item.date, ...quote };
  });
  return { ...presentationText(input), unit, priceUnit, observations };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCandlestickOpeningGapVolume(parameters, measureText, options, localize);
  return { body: React.createElement(CandlestickOpeningGapVolumeBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
