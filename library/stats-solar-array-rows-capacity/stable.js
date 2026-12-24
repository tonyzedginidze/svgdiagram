import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PANEL, SolarArrayBody, layoutSolarArray, panelCounts } from "./stats-solar-array-rows-capacity.jsx";

export const id = "stats-solar-array-rows-capacity";

const LIMITS = Object.freeze({ min: 3, max: 6, label: 24, unit: 12, valueLabel: 16, remainingLabel: 16, utilizationLabel: 24, amount: 1e12 });

export const systemInstruction = `Show how much of each resource's installed capacity is running as rows of tilted solar panels on stands, one row per resource, one panel per unitValue of its capacity, so row length is the installed capacity on one shared scale: panels counted from the left are online in dark glass with their cell grid, the rest are grayed with a cross as offline, and a tag at each row's end gives the derived share online with the supplied amounts. Use for capacity utilisation: generating sites online against installed capacity, production lines running against those installed, servers in service against racked, delivery vans on the road against the fleet, or staffed seats against those available.
Give unit, the unit of the amounts (1 to ${LIMITS.unit} characters, such as MW or servers); unitValue, the amount one panel stands for, chosen so every capacity is at most ${PANEL.max} panels and every capacity and value is a whole multiple of it (capacity 40 and value 35 with unitValue 5 draw 8 panels, 7 of them online); and resources, ${LIMITS.min} to ${LIMITS.max} rows in the request's order, each with a distinct label (1 to ${LIMITS.label} characters), capacity, the supplied installed amount (more than zero), and value, the supplied amount online or running (zero up to capacity). Give valueLabel, the name of the online state (1 to ${LIMITS.valueLabel} characters, such as Online); remainingLabel, the name of the derived capacity not running (1 to ${LIMITS.remainingLabel} characters, such as Offline); and utilizationLabel, the heading of the derived rounded share online (1 to ${LIMITS.utilizationLabel} characters, such as Running, rounded). Use only supplied amounts; never invent or estimate them. Shares are derived.
${presentationInstruction("that names what is running against its capacity")}`;

const resourceProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Row name." },
  capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount, description: "Supplied installed amount, a whole multiple of unitValue." },
  value: { type: "number", minimum: 0, maximum: LIMITS.amount, description: "Supplied amount online, a whole multiple of unitValue and at most capacity." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Unit of the amounts." },
    unitValue: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount, description: "Amount one panel stands for." },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "Name of the online state." },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel, description: "Name of the derived capacity not running." },
    utilizationLabel: { type: "string", minLength: 1, maxLength: LIMITS.utilizationLabel, description: "Heading of the derived rounded share online." },
    resources: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Rows in the request's order.",
      items: { type: "object", additionalProperties: false, properties: resourceProperties, required: ["label", "capacity", "value"] },
    },
  },
  required: ["unit", "unitValue", "valueLabel", "remainingLabel", "utilizationLabel", "resources"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function positive(value, field) {
  const number = requiredNumber(value, field, { min: 0, max: LIMITS.amount });
  if (number <= 0) throw new TypeError(`${field} must be more than zero`);
  return number;
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const resources = requireList(value.resources, "resources", { min: LIMITS.min, max: LIMITS.max, noun: "resources" }).map((resource, index) => {
    const field = `resources[${index}]`;
    requireKnownFields(requireObject(resource, field), field, resourceProperties);
    return {
      label: requiredText(resource.label, `${field}.label`, { max: LIMITS.label }),
      capacity: positive(resource.capacity, `${field}.capacity`),
      value: requiredNumber(resource.value, `${field}.value`, { min: 0, max: LIMITS.amount }),
    };
  });
  requireDistinctText(resources.map((resource) => resource.label), "resources labels");
  const unitValue = positive(value.unitValue, "unitValue");
  panelCounts(unitValue, resources);
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    unitValue,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }),
    utilizationLabel: requiredText(value.utilizationLabel, "utilizationLabel", { max: LIMITS.utilizationLabel }),
    resources,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSolarArray(parameters, measureText, options, localize);
  return { body: React.createElement(SolarArrayBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
