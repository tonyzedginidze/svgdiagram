import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { BridgeBody, SPAN, layoutBridge, spanLengths } from "./roadmap-bridge-spans-duration-lengths-pier-marks.jsx";

export const id = "roadmap-bridge-spans-duration-lengths-pier-marks";

const LIMITS = Object.freeze({ phases: [3, 6], name: 22, unit: 12 });

export const systemInstruction = `Show a plan of consecutive phases as an arched bridge from one bank to the other: each phase is one span whose length is its duration, so long and short phases are seen at once and the elapsed time is marked at every pier. It suits a migration, a product build, a construction or onboarding program, or a hiring plan. Give unit (1–${LIMITS.unit} characters), the plural time unit every duration is in, such as weeks, days or months. Give three to six phases in order, each with a distinct name of 1–${LIMITS.name} characters and a duration above zero in that unit. No phase may be far shorter than the others, since its span would be too narrow to draw. Take durations from the request, converting them to one unit when it gives several; never invent a duration. The diagram derives the elapsed marks and the total, so never add them yourself. ${presentationInstruction("that names where the plan starts and where it leads")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    phases: {
      type: "array",
      minItems: LIMITS.phases[0],
      maxItems: LIMITS.phases[1],
      items: {
        type: "object",
        properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.name }, duration: { type: "number", exclusiveMinimum: 0 } },
        required: ["name", "duration"],
      },
    },
  },
  required: ["unit", "phases"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.phases, "phases", { min: LIMITS.phases[0], max: LIMITS.phases[1], noun: "phases" });
  const phases = value.phases.map((phase, index) => {
    const field = `phases[${index}]`;
    requireObject(phase, field);
    const duration = requiredNumber(phase.duration, `${field}.duration`);
    if (duration <= 0) throw new TypeError(`${field}.duration must be a finite number above zero`);
    return { name: requiredText(phase.name, `${field}.name`, { max: LIMITS.name }), duration };
  });
  requireDistinctText(phases.map((phase) => phase.name), "Phase names");
  if (!Number.isFinite(sumAmounts(phases.map((phase) => phase.duration)))) throw new TypeError("phases total duration must be finite");
  const narrowest = spanLengths(phases.map((phase) => phase.duration)).findIndex((length) => length < SPAN.minLength);
  if (narrowest >= 0) throw new TypeError(`phases[${narrowest}].duration is too short beside the others to draw as a span`);
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), phases };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBridge(parameters, measureText, localize);
  return {
    body: React.createElement(BridgeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
