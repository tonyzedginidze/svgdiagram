import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CoilSpringsBody, layoutCoilSprings } from "./chart-coil-springs-load-compression.jsx";

export const id = "chart-coil-springs-load-compression";

const LIMITS = Object.freeze({ min: 3, max: 6, label: 18, unit: 20, amount: 1e12 });

export const systemInstruction = `Show springs under load: a row of coil springs, each carrying a weight and pressed down in proportion to its load as a share of its capacity, from free length at no load to closed coils at capacity; a spring loaded past capacity bottoms out under a warning-colored weight. Use for how close teams, systems or budgets are to their limit: team workload against capacity, server load against limits, support queues against staffing.
Give resources, ${LIMITS.min} to ${LIMITS.max} in the order to show, each with label (1 to ${LIMITS.label} characters), value, the supplied current load (zero or more), and capacity, the supplied amount it can carry (more than zero), both in one unit; and unit, the plural noun for that unit (1 to ${LIMITS.unit} characters, such as tickets or hours). Use only supplied numbers; never invent or estimate them. Percentages are derived.
${presentationInstruction("that names what is under load")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    resources: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "The loaded resources in the order to show.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Resource name." },
          value: { type: "number", minimum: 0, maximum: LIMITS.amount, description: "Supplied current load." },
          capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount, description: "Supplied amount the resource can carry." },
        },
        required: ["label", "value", "capacity"],
      },
    },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for the load unit." },
  },
  required: ["resources", "unit"],
};

export const options = {
  accent: { type: "color", label: "Weights", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const resources = requireList(value.resources, "resources", { min: LIMITS.min, max: LIMITS.max, noun: "resources" }).map((resource, index) => {
    const field = `resources[${index}]`;
    requireKnownFields(requireObject(resource, field), field, responseSchema.properties.resources.items.properties);
    const capacity = requiredNumber(resource.capacity, `${field}.capacity`, { min: 0, max: LIMITS.amount });
    if (capacity <= 0) throw new TypeError(`${field}.capacity must be more than zero`);
    return {
      label: requiredText(resource.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(resource.value, `${field}.value`, { min: 0, max: LIMITS.amount }),
      capacity,
    };
  });
  requireDistinctText(resources.map((resource) => resource.label), "resources labels");
  return { ...presentationText(value), resources, unit: requiredText(value.unit, "unit", { max: LIMITS.unit }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCoilSprings(parameters, measureText, options, localize);
  return { body: React.createElement(CoilSpringsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
