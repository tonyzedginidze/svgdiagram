import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { HighwayBody, MIN_SHARE, layoutHighway } from "./flow-highway-on-off-ramps.jsx";

export const id = "flow-highway-on-off-ramps";

const DIRECTIONS = Object.freeze(["in", "out"]);

const LIMITS = Object.freeze({
  ramps: { min: 3, max: 8 },
  label: 28,
  sideLabel: 24,
  unit: 16,
  maxValue: 1e12,
});

const rampProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: {
    type: "number",
    exclusiveMinimum: 0,
    maximum: LIMITS.maxValue,
    description: "The supplied positive amount joining or leaving here, in the same unit as total, before display formatting.",
  },
  direction: { type: "string", enum: DIRECTIONS, description: "in for an on-ramp joining the flow (the class named by inLabel), out for an off-ramp leaving it (the class named by outLabel)." },
};

const sharePercent = Math.round(MIN_SHARE * 100);

export const systemInstruction = `Show a running quantity over a period as a highway seen from above, as wide as the quantity at every point, with ${LIMITS.ramps.min} to ${LIMITS.ramps.max} ramps in order: on-ramps merge in from the far side and widen it by exactly their amount, off-ramps exit on the near side and narrow it by exactly theirs, so the road's width between ramps is the running total. Use for a customer or subscriber base gaining and losing members, headcount with hires and leavers, inventory with receipts and shipments, a cash balance with inflows and outflows, or a user base with sign-ups and churn.
Give startLabel, 1 to ${LIMITS.sideLabel} characters naming the opening amount (such as Customers on 1 Jan), and total, the supplied opening amount. Give endLabel, 1 to ${LIMITS.sideLabel} characters naming the closing amount (such as Customers on 31 Dec), which is derived from the ramps and never supplied. Give the ramps in the order they happen or are listed, each with a label of 1 to ${LIMITS.label} characters, its supplied value and its direction: in for an amount joining, out for one leaving. Name the two classes with inLabel and outLabel (1 to ${LIMITS.sideLabel} characters each, such as Joined and Left, or Received and Shipped), and give at least one ramp in each direction. Every ramp's value and every running total after each ramp must be at least ${sharePercent}% of the largest running total, so all of them can be drawn to scale. Give unit only when the request supplies a common unit (such as %, USD M or units).
Copy every supplied number exactly; never invent amounts, ramps, directions or units, and never round them to make a closing figure agree.
${presentationInstruction("that names the quantity and how it changed")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    startLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the opening amount." },
    total: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.maxValue, description: "The supplied opening amount, in the common unit." },
    endLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the derived closing amount." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of total and the values. Omit when none is supplied." },
    inLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the class of amounts that join." },
    outLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the class of amounts that leave." },
    ramps: {
      type: "array",
      minItems: LIMITS.ramps.min,
      maxItems: LIMITS.ramps.max,
      items: { type: "object", additionalProperties: false, properties: rampProperties, required: ["label", "value", "direction"] },
    },
  },
  required: ["startLabel", "total", "endLabel", "inLabel", "outLabel", "ramps"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validRamp(ramp, index) {
  const field = `ramps[${index}]`;
  requireObject(ramp, field);
  requireKnownFields(ramp, field, rampProperties);
  return {
    label: requiredText(ramp.label, `${field}.label`, { max: LIMITS.label }),
    value: requiredNumber(ramp.value, `${field}.value`, { min: Number.MIN_VALUE, max: LIMITS.maxValue }),
    direction: requireChoice(ramp.direction, `${field}.direction`, DIRECTIONS),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const startLabel = requiredText(value.startLabel, "startLabel", { max: LIMITS.sideLabel });
  const total = requiredNumber(value.total, "total", { min: Number.MIN_VALUE, max: LIMITS.maxValue });
  const endLabel = requiredText(value.endLabel, "endLabel", { max: LIMITS.sideLabel });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const inLabel = requiredText(value.inLabel, "inLabel", { max: LIMITS.sideLabel });
  const outLabel = requiredText(value.outLabel, "outLabel", { max: LIMITS.sideLabel });
  requireDistinctText([inLabel, outLabel], "inLabel and outLabel");
  const ramps = requireList(value.ramps, "ramps", { ...LIMITS.ramps, noun: "ramps" }).map(validRamp);
  requireDistinctText([startLabel, endLabel, ...ramps.map((ramp) => ramp.label)], "startLabel, endLabel and ramp labels");
  for (const direction of DIRECTIONS) {
    if (!ramps.some((ramp) => ramp.direction === direction)) throw new TypeError(`ramps must include at least one ramp with direction ${direction}`);
  }
  const running = [total];
  ramps.forEach((ramp, index) => {
    const next = sumAmounts([running.at(-1), ramp.direction === "in" ? ramp.value : -ramp.value]);
    if (!(next > 0)) throw new TypeError(`ramps[${index}] leaves a running total of ${next}; every running total must stay above zero`);
    running.push(next);
  });
  const busiest = Math.max(...running);
  running.forEach((amount, index) => {
    if (amount < busiest * MIN_SHARE) throw new TypeError(`${index ? `the running total after ramps[${index - 1}]` : "total"} (${amount}) must be at least ${sharePercent}% of the largest running total (${busiest}) to be drawn to scale`);
  });
  ramps.forEach((ramp, index) => {
    if (ramp.value < busiest * MIN_SHARE) throw new TypeError(`ramps[${index}].value must be at least ${sharePercent}% of the largest running total (${busiest}) to be drawn to scale; received ${ramp.value}`);
  });
  return {
    ...presentationText(value),
    startLabel,
    total,
    endLabel,
    ...(unit !== undefined && { unit }),
    inLabel,
    outLabel,
    ramps,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHighway(parameters, measureText, options, localize);
  return {
    body: React.createElement(HighwayBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
