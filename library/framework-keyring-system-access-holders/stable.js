import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { KeyringBody, layoutKeyring } from "./framework-keyring-system-access-holders.jsx";

export const id = "framework-keyring-system-access-holders";

const LIMITS = Object.freeze({ min: 4, max: 10, label: 28, holders: 9999 });

export const systemInstruction = `Show who holds the keys: one solid key per system, resource or responsibility on a single steel keyring, each key colored by how many people hold a copy (one holder, two to three, four or more), keys held by exactly one person flagged with a warning tag, and the number of single-holder keys counted inside the ring. Use for access concentration and bus-factor reviews: admin rights per production system, people who can approve payments per account, signatories per bank account, on-call engineers able to restore each service, people trained on each critical machine.
Give systems, ${LIMITS.min} to ${LIMITS.max}, in the order to read clockwise from the top, each with label, the system's name (1 to ${LIMITS.label} characters), and value, the supplied whole number of people who hold access to it (1 or more). Use only supplied counts; never invent or estimate them.
${presentationInstruction("that names what access is being reviewed")}`;

const systemProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Name of the system, resource or responsibility the key opens." },
  value: { type: "integer", minimum: 1, maximum: LIMITS.holders, description: "Supplied whole number of people holding access to it." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    systems: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "One key per system, read clockwise from the top.",
      items: { type: "object", additionalProperties: false, properties: systemProperties, required: ["label", "value"] },
    },
  },
  required: ["systems"],
};

export const options = {
  accent: { type: "color", label: "Keys", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validSystem(system, index) {
  const path = `systems[${index}]`;
  requireKnownFields(requireObject(system, path), path, systemProperties);
  return {
    label: requiredText(system.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(system.value, `${path}.value`, { min: 1, max: LIMITS.holders, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const systems = requireList(value.systems, "systems", { min: LIMITS.min, max: LIMITS.max, noun: "systems" }).map(validSystem);
  requireDistinctText(systems.map((system) => system.label), "system labels");
  return { ...presentationText(value), systems };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutKeyring(parameters, measureText, options, localize);
  return { body: React.createElement(KeyringBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
