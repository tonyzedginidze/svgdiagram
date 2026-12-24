import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BreakerPanelBody, layoutBreakerPanel } from "./stats-breaker-panel-tripped-circuits.jsx";

export const id = "stats-breaker-panel-tripped-circuits";

const LIMITS = Object.freeze({ min: 4, max: 10, label: 24, valueLabel: 20, flagLabel: 16, load: 200 });

export const systemInstruction = `Show an open electrical breaker panel: one breaker per circuit in two numbered columns, each switch on or tripped, beside a load bar drawn to scale of the circuit's load as a percentage of its own capacity, with a tick at 100%; the swung-open door's directory card lists each numbered circuit with its exact load and marks the tripped ones. Use to show which parts of a system gave way under load and how close the rest are: services that failed during a traffic peak, teams overloaded past capacity, budget lines frozen after overspending, suppliers that stopped delivering.
Give valueLabel, the heading naming what the loads measure (1 to ${LIMITS.valueLabel} characters, such as Peak load); flagLabel, the name of the tripped state (1 to ${LIMITS.flagLabel} characters, such as Tripped); and breakers, ${LIMITS.min} to ${LIMITS.max} circuits in the request's order, numbered from 1, each with label (1 to ${LIMITS.label} characters), loadPercent, the supplied load as a percentage of that circuit's own capacity (0 to ${LIMITS.load}, where 100 means exactly at capacity), and flagged, true only when the request says that circuit tripped, failed or was shut off. Use only supplied loads and states; never invent or estimate them.
${presentationInstruction("that names what was overloaded")}`;

const breakerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Circuit name." },
  loadPercent: { type: "number", minimum: 0, maximum: LIMITS.load, description: "Supplied load as a percentage of the circuit's own capacity, where 100 means exactly at capacity." },
  flagged: { type: "boolean", description: "Whether the circuit tripped." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "Heading naming what the loads measure." },
    flagLabel: { type: "string", minLength: 1, maxLength: LIMITS.flagLabel, description: "Name of the tripped state." },
    breakers: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Circuits in order, numbered from 1.",
      items: { type: "object", additionalProperties: false, properties: breakerProperties, required: ["label", "loadPercent", "flagged"] },
    },
  },
  required: ["valueLabel", "flagLabel", "breakers"],
};

export const options = {
  accent: { type: "color", label: "Load bars", optional: true },
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const breakers = requireList(value.breakers, "breakers", { min: LIMITS.min, max: LIMITS.max, noun: "breakers" }).map((breaker, index) => {
    const field = `breakers[${index}]`;
    requireKnownFields(requireObject(breaker, field), field, breakerProperties);
    if (typeof breaker.flagged !== "boolean") throw new TypeError(`${field}.flagged must be true or false`);
    return {
      label: requiredText(breaker.label, `${field}.label`, { max: LIMITS.label }),
      loadPercent: requiredNumber(breaker.loadPercent, `${field}.loadPercent`, { min: 0, max: LIMITS.load }),
      flagged: breaker.flagged,
    };
  });
  requireDistinctText(breakers.map((breaker) => breaker.label), "breakers labels");
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    flagLabel: requiredText(value.flagLabel, "flagLabel", { max: LIMITS.flagLabel }),
    breakers,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBreakerPanel(parameters, measureText, options, localize);
  return { body: React.createElement(BreakerPanelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
