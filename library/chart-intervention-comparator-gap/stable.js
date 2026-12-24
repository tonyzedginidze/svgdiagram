import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, calendarDay, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { InterventionGapBody, layoutInterventionGap } from "./chart-intervention-comparator-gap.jsx";

export const id = "chart-intervention-comparator-gap";
export const systemInstruction = `Compare aligned observations with an adjusted comparator that holds the mean pre-event gap fixed. Use for monitoring a product launch, process change or service rollout. Supply distinct targetLabel and comparisonLabel names up to 20 characters each, an eventLabel up to 17 characters, the exact eventDate as Gregorian YYYY-MM-DD, and one common unit up to 12 characters. Give 5 to 8 observations, strictly ordered by Gregorian YYYY-MM-DD date. Each observation supplies value and comparisonValue on the same measurement basis, from -1000000 to 1000000. Include at least two observations before the event and two on or after it. Never invent missing observations or infer a causal effect. ${presentationInstruction("that names the monitored change")}`;
const DATE_FIELD = Object.freeze({ type: "string", format: "date", minLength: 10, maxLength: 10 });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    targetLabel: {"type": "string", "minLength": 1, "maxLength": 20},
    comparisonLabel: {"type": "string", "minLength": 1, "maxLength": 20},
    eventLabel: {"type": "string", "minLength": 1, "maxLength": 17},
    eventDate: DATE_FIELD,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    observations: {
      "type": "array",
      "minItems": 5,
      "maxItems": 8,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "date": DATE_FIELD,
          "value": {
            "type": "number",
            "minimum": -1000000,
            "maximum": 1000000
          },
          "comparisonValue": {
            "type": "number",
            "minimum": -1000000,
            "maximum": 1000000
          }
        },
        "required": [
          "date",
          "value",
          "comparisonValue"
        ]
      }
    },
  },
  required: ["targetLabel","comparisonLabel","eventLabel","eventDate","unit","observations"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const textKey = (key) => requiredText(input[key], key, { max: fields[key].maxLength });
  const targetLabel = textKey("targetLabel");
  const comparisonLabel = textKey("comparisonLabel");
  const eventLabel = textKey("eventLabel");
  const unit = textKey("unit");
  requireDistinctText([targetLabel, comparisonLabel], "group labels");
  calendarDay(input.eventDate, "eventDate");
  const schema = fields.observations.items.properties;
  const observations = requireList(input.observations, "observations", { min: fields.observations.minItems, max: fields.observations.maxItems, noun: "paired dates" }).map((entry, i) => {
    const field = "observations[" + i + "]";
    requireKnownFields(entry, field, schema);
    calendarDay(entry.date, field + ".date");
    return {
      date: entry.date,
      value: requiredNumber(entry.value, field + ".value", { min: schema.value.minimum, max: schema.value.maximum }),
      comparisonValue: requiredNumber(entry.comparisonValue, field + ".comparisonValue", { min: schema.comparisonValue.minimum, max: schema.comparisonValue.maximum }),
    };
  });
  if (observations.some((entry, i) => i && entry.date <= observations[i - 1].date)) throw new TypeError("Observation days must be strictly chronological");
  const before = observations.filter(({ date }) => date < input.eventDate).length;
  if (before < 2 || observations.length - before < 2) throw new TypeError("Supply at least two observations before the change and two on or after it");
  return { ...presentationText(input), targetLabel, comparisonLabel, eventLabel, unit, eventDate: input.eventDate, observations };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInterventionGap(parameters, measureText, options, localize);
  return { body: React.createElement(InterventionGapBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
