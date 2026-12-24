import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, NUMERIC_AXIS_SCHEMA, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredNumber, requiredText, validNumericAxis,
} from "svgdiagram-ai/kit";
import { FruitTreeBody, layoutFruitTree } from "./matrix-low-hanging-fruit-tree-effort-heights.jsx";

export const id = "matrix-low-hanging-fruit-tree-effort-heights";

const LIMITS = Object.freeze({ entries: [3, 10], label: 22, valueLabel: 28, unit: 12, capacityLabel: 30, amount: 1000000000 });

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  y: { type: "number", minimum: 0, maximum: LIMITS.amount },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount },
};

export const systemInstruction = `Show which options are the low-hanging fruit: each option is a fruit on a tree, hung exactly at its effort on a vertical scale that starts at the ground, so the easiest hang lowest, and drawn with an area proportional to its payoff. Suits backlog ideas, cost-saving measures, sales opportunities, process fixes or research bets.
Give yAxis with a label of 1–24 characters naming the effort measure (such as Effort or Time to deliver) and, when it has one, a unit of 1–12 characters (such as weeks or person-days). Give valueLabel of 1–${LIMITS.valueLabel} characters naming the payoff (such as Added monthly revenue) and unit of 1–${LIMITS.unit} characters for it (such as k EUR or hours saved). Give ${LIMITS.entries[0]} to ${LIMITS.entries[1]} entries, each with a distinct label of 1–${LIMITS.label} characters, y, its supplied effort as a nonnegative number in the effort unit, and value, its supplied payoff as a positive number. Efforts and payoffs come only from the request: never invent, estimate, rank into scores or rescale them. When the request states how much effort is available or acceptable now, give capacity, that amount in the effort unit, with capacityLabel of 1–${LIMITS.capacityLabel} characters naming it (such as Within reach this quarter); give both or neither. ${presentationInstruction("that names the options being weighed")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    yAxis: NUMERIC_AXIS_SCHEMA,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    entries: { type: "array", minItems: LIMITS.entries[0], maxItems: LIMITS.entries[1], items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "y", "value"] } },
    capacity: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.capacityLabel },
  },
  required: ["yAxis", "valueLabel", "unit", "entries"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.yAxis, "yAxis", NUMERIC_AXIS_SCHEMA.properties);
  const entries = requireList(value.entries, "entries", { min: LIMITS.entries[0], max: LIMITS.entries[1], noun: "options" }).map((entry, index) => {
    const field = `entries[${index}]`;
    requireKnownFields(entry, field, entryProperties);
    const amount = requiredNumber(entry.value, `${field}.value`, { min: 0, max: LIMITS.amount });
    if (amount === 0) throw new TypeError(`${field}.value must be greater than zero: a fruit's area is its payoff`);
    return { label: requiredText(entry.label, `${field}.label`, { max: LIMITS.label }), y: requiredNumber(entry.y, `${field}.y`, { min: 0, max: LIMITS.amount }), value: amount };
  });
  requireDistinctText(entries.map((entry) => entry.label), "option labels");
  if ((value.capacity === undefined) !== (value.capacityLabel === undefined)) throw new TypeError("Give capacity and capacityLabel together, or neither");
  const reach = value.capacity === undefined ? {} : {
    capacity: requiredNumber(value.capacity, "capacity", { min: 0, max: LIMITS.amount }),
    capacityLabel: requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel }),
  };
  if (reach.capacity === 0) throw new TypeError("capacity must be greater than zero");
  return {
    ...presentationText(value), yAxis: validNumericAxis(value.yAxis, "yAxis"),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    entries, ...reach,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFruitTree(parameters, measureText, options, localize);
  return {
    body: React.createElement(FruitTreeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
