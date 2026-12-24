import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GardenHoseKinksBody, MINIMUM_REMAINING_SHARE, layoutGardenHoseKinks, remainingShares } from "./flow-garden-hose-kinks-throughput.jsx";

export const id = "flow-garden-hose-kinks-throughput";

const LIMITS = Object.freeze({ kinks: { min: 2, max: 6 }, label: 24, sourceLabel: 28, remainingLabel: 28 });

export const systemInstruction = `Show how blockers restrict throughput as kinks in a garden hose: a tap on a wall feeds the hose, each kink squeezes it so that only part of the arriving flow gets through, and the spray at the nozzle is to scale of what is left. It suits a sales pipeline slowed by approvals, a delivery process held up by handoffs, a data pipeline losing records at each check, or a hiring process losing candidates at each step. Give a sourceLabel of 1–${LIMITS.sourceLabel} characters naming the full flow entering at the tap, and a remainingLabel of 1–${LIMITS.remainingLabel} characters naming what comes out of the nozzle. Give ${LIMITS.kinks.min} to ${LIMITS.kinks.max} kinks in the order the flow meets them, each with a distinct label of 1–${LIMITS.label} characters naming the blocker and lossPercent, a whole number from 1 to 99: the percentage of the flow reaching that kink which it stops (20 means a fifth of what arrives is lost there). At least 10% of the full flow must reach the nozzle. The diagram derives the flow after each kink and at the nozzle, so never add them yourself. Never invent percentages: every lossPercent comes from the request. ${presentationInstruction("that names the flow and what restricts it")}`;

const kinkProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  lossPercent: { type: "integer", minimum: 1, maximum: 99, description: "Whole percentage of the flow reaching this kink that it stops, where 20 means 20%." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sourceLabel: { type: "string", minLength: 1, maxLength: LIMITS.sourceLabel },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    kinks: {
      type: "array",
      minItems: LIMITS.kinks.min,
      maxItems: LIMITS.kinks.max,
      items: { type: "object", additionalProperties: false, properties: kinkProperties, required: ["label", "lossPercent"] },
    },
  },
  required: ["sourceLabel", "remainingLabel", "kinks"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validKink(kink, index) {
  const field = `kinks[${index}]`;
  requireObject(kink, field);
  requireKnownFields(kink, field, kinkProperties);
  return {
    label: requiredText(kink.label, `${field}.label`, { max: LIMITS.label }),
    lossPercent: requiredNumber(kink.lossPercent, `${field}.lossPercent`, { min: 1, max: 99, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const kinks = requireList(value.kinks, "kinks", { ...LIMITS.kinks, noun: "kinks" }).map(validKink);
  requireDistinctText(kinks.map((kink) => kink.label), "Kink labels");
  if (remainingShares(kinks).at(-1).share < MINIMUM_REMAINING_SHARE) {
    throw new TypeError(`kinks together stop too much: at least ${MINIMUM_REMAINING_SHARE * 100}% of the full flow must reach the nozzle to draw its water`);
  }
  return {
    ...presentationText(value),
    sourceLabel: requiredText(value.sourceLabel, "sourceLabel", { max: LIMITS.sourceLabel }),
    remainingLabel: requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel }),
    kinks,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGardenHoseKinks(parameters, measureText, options, localize);
  return { body: React.createElement(GardenHoseKinksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
