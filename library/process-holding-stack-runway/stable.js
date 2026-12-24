import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HoldingStackBody, layoutHoldingStack } from "./process-holding-stack-runway.jsx";

export const id = "process-holding-stack-runway";

const LIMITS = Object.freeze({ entries: { min: 2, max: 6 }, label: 28, name: 32, description: 40, durationLabel: 24, value: 24 });

export const systemInstruction = `Show a queue of ${LIMITS.entries.min} to ${LIMITS.entries.max} items waiting on one constrained resource as aircraft in a holding stack: one oval racetrack per item stacked by altitude, the lowest landing next on a runway that stands for the resource, each plane trailed by one tile per whole unit of time it has waited. Use for any queue served one at a time: projects waiting for an architecture review board, features waiting for a launch slot, requests waiting on a data team, patients waiting for a theatre slot.
Give name, the resource the items wait for (1 to ${LIMITS.name} characters); description, its throughput exactly as the request states it (1 to ${LIMITS.description} characters, such as 2 review slots per week); inService, only when the request names it, the item the resource is serving now (1 to ${LIMITS.label} characters); durationLabel, a heading naming the waits and their unit (1 to ${LIMITS.durationLabel} characters, such as Weeks holding or Days waiting); entries in queue order, the next to be served first, each with a label of 1 to ${LIMITS.label} characters and value, the supplied whole number of time units it has waited so far, from 0 to ${LIMITS.value}. Choose the unit so every wait fits. Use only supplied waits and order; never invent, estimate or round them. Equal spacing between levels shows order only.
${presentationInstruction("that names the queue")}`;

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 0, maximum: LIMITS.value, description: "Supplied whole time units this item has waited so far." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    name: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "The constrained resource the items wait for." },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description, description: "The resource's throughput as written." },
    inService: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "The item the resource is serving now, only when supplied." },
    durationLabel: { type: "string", minLength: 1, maxLength: LIMITS.durationLabel, description: "Heading naming the waits and their unit." },
    entries: {
      type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, description: "Queue order, the next to be served first.",
      items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "value"] },
    },
  },
  required: ["name", "description", "durationLabel", "entries"],
};

export const options = {
  accent: { type: "color", label: "Plane and trail accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validEntry(entry, index) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  return {
    label: requiredText(entry.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(entry.value, `${path}.value`, { min: 0, max: LIMITS.value, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map(validEntry);
  const inService = optionalText(value.inService, "inService", { max: LIMITS.label });
  requireDistinctText([...entries.map((entry) => entry.label), ...(inService === undefined ? [] : [inService])], "entry labels and inService");
  return {
    ...presentationText(value),
    name: requiredText(value.name, "name", { max: LIMITS.name }),
    description: requiredText(value.description, "description", { max: LIMITS.description }),
    ...(inService === undefined ? {} : { inService }),
    durationLabel: requiredText(value.durationLabel, "durationLabel", { max: LIMITS.durationLabel }),
    entries,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHoldingStack(parameters, measureText, options, localize);
  return { body: React.createElement(HoldingStackBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
