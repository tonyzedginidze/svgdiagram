import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ForceFieldBody, layoutForceField } from "./framework-force-field-opposed-tapered-arrows.jsx";

export const id = "framework-force-field-opposed-tapered-arrows";

const LIMITS = Object.freeze({ forces: [2, 5], label: 28, heading: 24, center: 40, strength: [1, 5] });

export const systemInstruction = `Show a force-field analysis: one proposed change on a central wall, the forces driving it pressing from the left and the forces restraining it pressing from the right, each as a solid arrow whose length is its strength. It suits weighing a tool adoption, a reorganization, a policy or pricing change, or a migration. Give center (1–${LIMITS.center} characters), the proposed change. Give drivingLabel and restrainingLabel, each 1–${LIMITS.heading} characters, naming the two sides in the request's terms, such as Driving forces and Restraining forces. Give two to five driving forces and two to five restraining forces in the request's order; the sides are independent lists and need not be the same length. Each force has a distinct label of 1–${LIMITS.label} characters and a strength, a whole number from ${LIMITS.strength[0]} (weak) to ${LIMITS.strength[1]} (strong). Take every strength from the request; never invent a score or infer one from descriptive wording. Equal strengths are allowed. ${presentationInstruction("that names the change being weighed")}`;

const forceSchema = {
  type: "array",
  minItems: LIMITS.forces[0],
  maxItems: LIMITS.forces[1],
  items: {
    type: "object",
    properties: {
      label: { type: "string", minLength: 1, maxLength: LIMITS.label },
      strength: { type: "integer", minimum: LIMITS.strength[0], maximum: LIMITS.strength[1] },
    },
    required: ["label", "strength"],
  },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    drivingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    restrainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    driving: forceSchema,
    restraining: forceSchema,
  },
  required: ["center", "drivingLabel", "restrainingLabel", "driving", "restraining"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validForces(forces, field) {
  requireList(forces, field, { min: LIMITS.forces[0], max: LIMITS.forces[1], noun: "forces" });
  return forces.map((force, index) => {
    const at = `${field}[${index}]`;
    requireObject(force, at);
    return {
      label: requiredText(force.label, `${at}.label`, { max: LIMITS.label }),
      strength: requiredNumber(force.strength, `${at}.strength`, { min: LIMITS.strength[0], max: LIMITS.strength[1], integer: true }),
    };
  });
}

export function validate(value) {
  requireObject(value, "parameters");
  const driving = validForces(value.driving, "driving");
  const restraining = validForces(value.restraining, "restraining");
  requireDistinctText([...driving, ...restraining].map((force) => force.label), "Force labels");
  const drivingLabel = requiredText(value.drivingLabel, "drivingLabel", { max: LIMITS.heading });
  const restrainingLabel = requiredText(value.restrainingLabel, "restrainingLabel", { max: LIMITS.heading });
  requireDistinctText([drivingLabel, restrainingLabel], "drivingLabel and restrainingLabel");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: LIMITS.center }), drivingLabel, restrainingLabel, driving, restraining };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutForceField(parameters, measureText, localize);
  return {
    body: React.createElement(ForceFieldBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
