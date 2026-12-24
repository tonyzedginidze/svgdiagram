import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PDCA_QUARTERS, PdcaSlopeBody, layoutPdcaSlope } from "./framework-pdca-wheels-slope-standard-wedges.jsx";

export const id = "framework-pdca-wheels-slope-standard-wedges";

const LIMITS = Object.freeze({ cycles: { min: 2, max: 5 }, period: 16, standard: 48, valueLabel: 28, unit: 8, stageName: 10 });

export const systemInstruction = `Show ${LIMITS.cycles.min} to ${LIMITS.cycles.max} successive Plan-Do-Check-Act improvement cycles as wheels climbing a solid slope: each wheel stands at the height of the level the cycle reached on one stated scale and is held from rolling back by a wedge named with the standard that locked the gain in. Use for continuous improvement measured over time: a production line's yield, a service team's resolution rate, a product's maturity score or a team's capability level.
Give valueLabel, 1 to ${LIMITS.valueLabel} characters naming what the level measures; optionally unit, 1 to ${LIMITS.unit} characters (such as %); minimum and maximum, the bounds of the stated scale (minimum below maximum). Give the cycles in time order, each with a period of 1 to ${LIMITS.period} characters, its value (a number from minimum to maximum, never lower than the previous cycle's) and a standard of 1 to ${LIMITS.standard} characters naming the specific standard, rule or practice that held that gain. Take every number from the request; never invent levels or periods. Wheel spacing shows order only.
Only when the request is in another language than English, give stageNames: exactly four distinct translated names of Plan, Do, Check and Act, in that order, 1 to ${LIMITS.stageName} characters each.
${presentationInstruction("that names the improvement and what it measures")}`;

const cycleProperties = {
  period: { type: "string", minLength: 1, maxLength: LIMITS.period },
  value: { type: "number" },
  standard: { type: "string", minLength: 1, maxLength: LIMITS.standard },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", maxLength: LIMITS.unit },
    minimum: { type: "number" },
    maximum: { type: "number" },
    cycles: { type: "array", minItems: LIMITS.cycles.min, maxItems: LIMITS.cycles.max, items: { type: "object", additionalProperties: false, properties: cycleProperties, required: ["period", "value", "standard"] } },
    stageNames: { type: "array", minItems: PDCA_QUARTERS.length, maxItems: PDCA_QUARTERS.length, items: { type: "string", minLength: 1, maxLength: LIMITS.stageName } },
  },
  required: ["valueLabel", "minimum", "maximum", "cycles"],
};

export const options = { ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };

function validCycle(cycle, index, scale) {
  const path = `cycles[${index}]`;
  requireKnownFields(cycle, path, cycleProperties);
  return {
    period: requiredText(cycle.period, `${path}.period`, { max: LIMITS.period }),
    value: requiredNumber(cycle.value, `${path}.value`, scale),
    standard: requiredText(cycle.standard, `${path}.standard`, { max: LIMITS.standard }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const minimum = requiredNumber(value.minimum, "minimum"), maximum = requiredNumber(value.maximum, "maximum");
  if (!(minimum < maximum)) throw new TypeError("minimum must be below maximum");
  const cycles = requireList(value.cycles, "cycles", { ...LIMITS.cycles, noun: "cycles" }).map((cycle, index) => validCycle(cycle, index, { min: minimum, max: maximum }));
  cycles.slice(1).forEach((cycle, index) => {
    if (cycle.value < cycles[index].value) throw new TypeError(`cycles[${index + 1}].value must not be below the previous cycle's value; give cycles in time order with non-decreasing levels`);
  });
  requireDistinctText(cycles.map((cycle) => cycle.period), "cycle periods");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  let stageNames;
  if (value.stageNames !== undefined) {
    stageNames = requireList(value.stageNames, "stageNames", { min: PDCA_QUARTERS.length, max: PDCA_QUARTERS.length, noun: "stage names" })
      .map((name, index) => requiredText(name, `stageNames[${index}]`, { max: LIMITS.stageName }));
    requireDistinctText(stageNames, "stageNames");
  }
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(unit !== undefined && { unit }),
    minimum, maximum, cycles,
    ...(stageNames && { stageNames }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPdcaSlope(parameters, measureText, options, localize);
  return { body: React.createElement(PdcaSlopeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
