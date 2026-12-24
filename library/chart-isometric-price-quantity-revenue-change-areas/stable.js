import React from "react";
import {
  englishLabels,
  NUMERIC_AXIS_SCHEMA,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
  validNumericAxis,
} from "svgdiagram-ai/kit";
import { RevenueAreasBody, layoutRevenueAreas } from "./chart-isometric-price-quantity-revenue-change-areas.jsx";
import { calculateRevenueChange } from "./revenue-change.js";

export const id = "chart-isometric-price-quantity-revenue-change-areas";
const IDS = Object.freeze(["original", "quantity", "price", "joint", "total"]);
const observationProperties = { quantity: { type: "integer", minimum: 1 }, unitPrice: { type: "number", exclusiveMinimum: 0 } };
const observationSchema = { type: "object", additionalProperties: false, properties: observationProperties, required: ["quantity", "unitPrice"] };
const axisProperties = { label: NUMERIC_AXIS_SCHEMA.properties.label };
const axisSchema = { type: "object", additionalProperties: false, properties: axisProperties, required: ["label"] };
const calloutProperties = { id: { type: "string", enum: IDS }, label: { type: "string", minLength: 1, maxLength: 24 } };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    before: observationSchema,
    after: observationSchema,
    xAxis: axisSchema,
    yAxis: axisSchema,
    prefix: { type: "string", maxLength: 8 },
    suffix: { type: "string", maxLength: 12 },
    callouts: { type: "array", minItems: 5, maxItems: 5, items: { type: "object", additionalProperties: false, properties: calloutProperties, required: ["id", "label"] } },
  },
  required: ["before", "after", "xAxis", "yAxis", "callouts"],
};
export const systemInstruction = `Explain the exact monetary change when both quantity and unit price increase, as one common-origin price-by-quantity area diagram. It suits ticket revenue, room revenue or purchasing cost. Give before and after, each with positive safe-whole-number quantity and positive finite unitPrice. Both after values must be strictly greater than their before values. Preserve supplied observations; never invent missing prices, units or balancing effects. Fractional quantities, decreases and mixed units are outside this composition.
Give xAxis.label naming quantity and yAxis.label naming unit price, each 1–24 characters. Optional prefix of up to 8 characters and suffix of up to 12 characters format all monetary amounts and unit-price ticks in the same supplied currency or magnitude. Give callouts, exactly one of each id: original names the original quantity times original price; quantity names the extra units at the original price; price names the price increase on original units; joint names both changes together; total names the new total. Their distinct labels are 1–24 characters in the request's language; use ordinary wording such as More tickets, Higher price and Both changes rather than unexplained interaction jargon.
Width is quantity, height is unit price, and front area is money. The four areas exactly add to the outer new-total rectangle. The new-total caption includes the exact added total in parentheses with a plus sign. Both axes start at zero and retain exact original and new datums. Shallow extrusion encodes no value. This arithmetic decomposition does not establish broader economic causation or forecast an outcome. Narrow parts retain their exact areas; do not change observations to make them larger.
${presentationInstruction("that asks why the total changed")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Added areas", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const observations = {};
  for (const key of ["before", "after"]) {
    requireKnownFields(value[key], key, observationProperties);
    const quantity = requiredNumber(value[key].quantity, `${key}.quantity`, { min: 1, integer: true });
    const unitPrice = requiredNumber(value[key].unitPrice, `${key}.unitPrice`);
    if (!(unitPrice > 0)) throw new TypeError(`${key}.unitPrice must be positive`);
    observations[key] = { quantity, unitPrice };
  }
  if (observations.after.quantity <= observations.before.quantity || observations.after.unitPrice <= observations.before.unitPrice) throw new TypeError("Both quantity and unit price must strictly increase in this composition");
  calculateRevenueChange(observations.before, observations.after);
  const axes = {};
  for (const key of ["xAxis", "yAxis"]) {
    requireKnownFields(value[key], key, axisProperties);
    axes[key] = validNumericAxis(value[key], key);
  }
  requireList(value.callouts, "callouts", { min: 5, max: 5, noun: "area labels" });
  const callouts = value.callouts.map((callout, index) => {
    const field = `callouts[${index}]`;
    requireKnownFields(callout, field, calloutProperties);
    return { id: requireChoice(callout.id, `${field}.id`, IDS), label: requiredText(callout.label, `${field}.label`, { max: 24 }) };
  });
  if (new Set(callouts.map(callout => callout.id)).size !== 5) throw new TypeError("Give every area role and the new total exactly once");
  requireDistinctText(callouts.map(callout => callout.label), "Area labels");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 8 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  return { ...presentationText(value), ...observations, ...axes, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), callouts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRevenueAreas(parameters, measureText, options, localize);
  return { body: React.createElement(RevenueAreasBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
