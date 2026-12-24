import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { TornadoBody, layoutTornado } from "./chart-tornado-base-line-swing-sorted-bars-input-captions.jsx";

export const id = "chart-tornado-base-line-swing-sorted-bars-input-captions";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const sensitivityProperties = { label: text(28), lowInput: text(16), lowValue: { type: "number" }, highInput: text(16), highValue: { type: "number" } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  valueLabel: text(28),
  baseLabel: text(16),
  base: { type: "number" },
  prefix: text(3),
  suffix: text(12),
  sensitivities: { type: "array", minItems: 4, maxItems: 10, items: { type: "object", additionalProperties: false, properties: sensitivityProperties, required: Object.keys(sensitivityProperties) } },
}, required: ["valueLabel", "baseLabel", "base", "sensitivities"] };
export const systemInstruction = `Show a one-at-a-time sensitivity analysis as a tornado chart: one supplied base-case outcome as a vertical line, and for each uncertain input a horizontal bar from the outcome at its low setting to the outcome at its high setting, on one shared scale, such as a business case's net present value, a project's finish date in days, a price scenario's margin or a forecast's annual revenue. Give valueLabel up to 28 characters naming the outcome measure, and baseLabel up to 16 characters naming the base case in the request's own terms and language, such as Base case. Give base as the supplied finite base-case outcome. Optional prefix of 1–3 characters is a supplied common currency symbol or code; optional suffix of 1–12 characters is the supplied common unit or magnitude. Give four to ten sensitivities, one per uncertain input, each with a distinct label up to 28 characters naming the input, lowInput and highInput up to 16 characters stating the supplied low and high settings tested (such as -10% and +10%, or 7% and 11%), and lowValue and highValue holding the supplied outcomes at those settings. The two outcomes of one input lie on opposite sides of the base or at it; an input whose both outcomes fall on the same side needs a different chart. The renderer orders bars by their swing, widest first, keeping supplied order for ties, so the chart narrows like a tornado. Preserve every supplied value exactly; never compute, round or invent outcomes, settings, probabilities or rankings, and do not call a side favorable unless the request says so. ${presentationInstruction("that names the outcome being tested")}`;
export const options = { ...Object.fromEntries(["typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])), accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: 28 });
  const baseLabel = requiredText(value.baseLabel, "baseLabel", { max: 16 });
  const base = requiredNumber(value.base, "base");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 }), suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  requireList(value.sensitivities, "sensitivities", { min: 4, max: 10, noun: "sensitivities" });
  const sensitivities = value.sensitivities.map((sensitivity, index) => {
    const field = `sensitivities[${index}]`;
    requireKnownFields(sensitivity, field, sensitivityProperties);
    const lowValue = requiredNumber(sensitivity.lowValue, `${field}.lowValue`), highValue = requiredNumber(sensitivity.highValue, `${field}.highValue`);
    if ((lowValue > base && highValue > base) || (lowValue < base && highValue < base)) throw new TypeError(`${field} has both outcomes on the same side of the base (${lowValue} and ${highValue} against ${base}); a tornado bar needs one outcome on each side of the base or at it`);
    return { label: requiredText(sensitivity.label, `${field}.label`, { max: 28 }), lowInput: requiredText(sensitivity.lowInput, `${field}.lowInput`, { max: 16 }), lowValue, highInput: requiredText(sensitivity.highInput, `${field}.highInput`, { max: 16 }), highValue };
  });
  requireDistinctText(sensitivities.map(sensitivity => sensitivity.label), "sensitivity labels");
  return { ...presentationText(value), valueLabel, baseLabel, base, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), sensitivities };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTornado(parameters, measureText, options, localize);
  return { body: React.createElement(TornadoBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
