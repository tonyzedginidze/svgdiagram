import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MetronomesBody, layoutMetronomes } from "./comparison-metronomes-release-cadence.jsx";

export const id = "comparison-metronomes-release-cadence";

const LIMITS = Object.freeze({ metronomes: { min: 3, max: 5 }, label: 22, unit: 18, targetLabel: 10 });

export const systemInstruction = `Show ${LIMITS.metronomes.min} to ${LIMITS.metronomes.max} items side by side as pyramid metronomes: the weight on each pendulum rod sits at the item's rate on one shared tempo scale (higher on the rod is slower, as on a real metronome), with an optional target marked on the scale. It suits release cadence per team, deploys per week by service, publishing frequency per channel, or inspections per month by site.
Give unit, 1–${LIMITS.unit} characters, the one rate unit every value shares, such as releases / month. Give the metronomes in the request's order, each with a distinct label of 1–${LIMITS.label} characters naming the item, value, its rate as a finite number of zero or more, and optionally target, its target rate in the same unit, only when the request states one. When any target is given, give targetLabel, 1–${LIMITS.targetLabel} characters, naming the target in the request's terms, such as Target or Plan. The diagram derives each difference from target, so never add it yourself. Never invent rates or targets: every number comes from the request.
${presentationInstruction("that names the items and how their pace compares")}`;

const metronomeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  target: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    metronomes: {
      type: "array",
      minItems: LIMITS.metronomes.min,
      maxItems: LIMITS.metronomes.max,
      items: { type: "object", additionalProperties: false, properties: metronomeProperties, required: ["label", "value"] },
    },
  },
  required: ["unit", "metronomes"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validMetronome(item, index) {
  const path = `metronomes[${index}]`;
  requireObject(item, path);
  requireKnownFields(item, path, metronomeProperties);
  const valid = { label: requiredText(item.label, `${path}.label`, { max: LIMITS.label }), value: requiredNumber(item.value, `${path}.value`, { min: 0 }) };
  if (item.target !== undefined) valid.target = requiredNumber(item.target, `${path}.target`, { min: 0 });
  return valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const metronomes = requireList(value.metronomes, "metronomes", { ...LIMITS.metronomes, noun: "metronomes" }).map(validMetronome);
  requireDistinctText(metronomes.map((item) => item.label), "Metronome labels");
  if (!metronomes.some((item) => item.value > 0 || (item.target ?? 0) > 0)) throw new TypeError("At least one value or target must be above zero to set the tempo scale");
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const targeted = metronomes.some((item) => item.target !== undefined);
  const targetLabel = optionalText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel });
  if (targeted && targetLabel === undefined) throw new TypeError("targetLabel is required when any metronome has a target");
  if (!targeted && targetLabel !== undefined) throw new TypeError("targetLabel is given only when some metronome has a target");
  return { ...presentationText(value), unit, ...(targetLabel === undefined ? {} : { targetLabel }), metronomes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMetronomes(parameters, measureText, options, localize);
  return { body: React.createElement(MetronomesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
