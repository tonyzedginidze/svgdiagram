import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RecurringWorkRendezvousBody, layoutRecurringWorkRendezvous } from "./cycle-recurring-work-rendezvous.jsx";

export const id = "cycle-recurring-work-rendezvous";
export const systemInstruction = `Give a common timeUnit up to 12 characters and a horizonLength from 4 to 90 whole units after time zero. Supply 3 or 4 distinctly named routines, each name up to 21 characters, with positive whole firstDue and repeatEvery. The first due time is within the window and each routine has one to twelve due times through the horizon inclusive. Use only exact supplied schedules. Treat results as scheduled due times, without claiming completed work or workload capacity. ${presentationInstruction("that names the recurring work window")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    timeUnit: {"type": "string", "minLength": 1, "maxLength": 12},
    horizonLength: {"type": "integer", "minimum": 4, "maximum": 90},
    routines: {
      "type": "array",
      "minItems": 3,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "firstDue": {
            "type": "integer",
            "minimum": 1,
            "maximum": 90
          },
          "repeatEvery": {
            "type": "integer",
            "minimum": 1,
            "maximum": 90
          }
        },
        "required": [
          "name",
          "firstDue",
          "repeatEvery"
        ]
      }
    },
  },
  required: ["timeUnit","horizonLength","routines"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const timeUnit = requiredText(input.timeUnit, "timeUnit", { max: fields.timeUnit.maxLength });
  const horizonLength = requiredNumber(input.horizonLength, "horizonLength", { min: fields.horizonLength.minimum, max: fields.horizonLength.maximum, integer: true });
  const schema = fields.routines.items.properties;
  const routines = requireList(input.routines, "routines", { min: fields.routines.minItems, max: fields.routines.maxItems }).map((entry, index) => {
    const field = "routines[" + index + "]";
    requireKnownFields(entry, field, schema);
    const name = requiredText(entry.name, field + ".name", { max: schema.name.maxLength });
    const firstDue = requiredNumber(entry.firstDue, field + ".firstDue", { min: schema.firstDue.minimum, max: horizonLength, integer: true });
    const repeatEvery = requiredNumber(entry.repeatEvery, field + ".repeatEvery", { min: schema.repeatEvery.minimum, max: schema.repeatEvery.maximum, integer: true });
    if (1 + Math.floor((horizonLength - firstDue) / repeatEvery) > 12) throw new RangeError(field + " has more than twelve due times");
    return { name, firstDue, repeatEvery };
  });
  requireDistinctText(routines.map(({ name }) => name), "routine names");
  return { ...presentationText(input), timeUnit, horizonLength, routines };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRecurringWorkRendezvous(parameters, measureText, options, localize);
  return { body: React.createElement(RecurringWorkRendezvousBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
