import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { VaultDoorBody, layoutVaultDoor } from "./framework-vault-door-bolts-controls.jsx";

export const id = "framework-vault-door-bolts-controls";

const LIMITS = Object.freeze({ controls: { min: 4, max: 10 }, label: 28, stateLabel: 16 });

export const systemInstruction = `Show the safeguards around one critical asset as a round vault door in its frame, with one locking bolt per control around the rim: an engaged bolt is thrown into its socket, a disengaged one is retracted and leaves its socket empty. Use for security controls on a critical system, approvals required before a release, conditions precedent before a deal closes, compliance checks on a regulated process, or launch gates on a product.
Give placedLabel and missingLabel, each 1 to ${LIMITS.stateLabel} characters, naming the two states in the request's terms, such as Engaged and Open or Met and Outstanding.
Give ${LIMITS.controls.min} to ${LIMITS.controls.max} controls in the order to place them clockwise around the door from the top, each with a distinct label of 1 to ${LIMITS.label} characters naming the control, and placed: true when the request says the control is in place, met or done, false when it is missing, outstanding or failing. Never guess a state the request does not give. Positions around the rim show order only; the engaged and open counts are derived from the states, so never invent numbers.
${presentationInstruction("that names the protected asset")}`;

const controlProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  placed: { type: "boolean", description: "True when the control is in place (its bolt engaged), false when it is not (its socket empty)." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    placedLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel },
    controls: {
      type: "array", minItems: LIMITS.controls.min, maxItems: LIMITS.controls.max, description: "Controls clockwise around the door from the top, one bolt each.",
      items: { type: "object", additionalProperties: false, properties: controlProperties, required: ["label", "placed"] },
    },
  },
  required: ["placedLabel", "missingLabel", "controls"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validControl(control, index) {
  const path = `controls[${index}]`;
  requireObject(control, path);
  requireKnownFields(control, path, controlProperties);
  if (typeof control.placed !== "boolean") throw new TypeError(`${path}.placed must be true or false`);
  return { label: requiredText(control.label, `${path}.label`, { max: LIMITS.label }), placed: control.placed };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const controls = requireList(value.controls, "controls", { ...LIMITS.controls, noun: "controls" }).map(validControl);
  requireDistinctText(controls.map((control) => control.label), "control labels");
  const placedLabel = requiredText(value.placedLabel, "placedLabel", { max: LIMITS.stateLabel });
  const missingLabel = requiredText(value.missingLabel, "missingLabel", { max: LIMITS.stateLabel });
  requireDistinctText([placedLabel, missingLabel], "state labels");
  return { ...presentationText(value), placedLabel, missingLabel, controls };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutVaultDoor(parameters, measureText, options, localize);
  return { body: React.createElement(VaultDoorBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
