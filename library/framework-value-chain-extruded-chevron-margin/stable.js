import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredNumber, requiredText, requirePercentageTotal,
} from "svgdiagram-ai/kit";
import { ValueChainBody, layoutValueChain } from "./framework-value-chain-extruded-chevron-margin.jsx";

export const id = "framework-value-chain-extruded-chevron-margin";

const LIMITS = Object.freeze({ primary: { min: 3, max: 6 }, support: { min: 2, max: 4 }, title: 28, heading: 24 });
const HEADINGS = ["primaryLabel", "supportLabel", "marginLabel"];

export const systemInstruction = `Show a value chain as one solid arrow: ${LIMITS.primary.min} to ${LIMITS.primary.max} primary activities as consecutive chevron segments pointing right, each as long as its share; ${LIMITS.support.min} to ${LIMITS.support.max} support activities as thin plates stacked above the whole row, each as thick as its share; and the margin as the arrowhead wedge. Use for a company, hospital, school or public service whose activities carry known shares of revenue or total value.
Give the primary activities in the order value flows (for Porter's model: inbound logistics, operations, outbound logistics, marketing and sales, service), each with a title of 1 to ${LIMITS.title} characters and its sharePercent. Give the support activities from the top plate down (for Porter's model: firm infrastructure, human resource management, technology development, procurement), each with a title and sharePercent. Give marginPercent, the margin as a percentage of the same whole. Every share is a positive percentage where 12 means 12%, and all shares plus the margin must total exactly 100. Numbers come only from the request; never invent, round or rebalance them.
primaryLabel, supportLabel and marginLabel are the three group headings (default Primary activities, Support activities, Margin): give all three, up to ${LIMITS.heading} characters each, only when the request is in another language, otherwise give none.
${presentationInstruction("that names the organization whose value chain it is")}`;

const activityProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  sharePercent: { type: "number", exclusiveMinimum: 0, maximum: 100 },
};
const activitiesSchema = ({ min, max }) => ({
  type: "array", minItems: min, maxItems: max,
  items: { type: "object", additionalProperties: false, properties: activityProperties, required: ["title", "sharePercent"] },
});

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    primaryActivities: activitiesSchema(LIMITS.primary),
    supportActivities: activitiesSchema(LIMITS.support),
    marginPercent: { type: "number", exclusiveMinimum: 0, maximum: 100 },
    ...Object.fromEntries(HEADINGS.map((key) => [key, { type: "string", minLength: 1, maxLength: LIMITS.heading }])),
  },
  required: ["primaryActivities", "supportActivities", "marginPercent"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function positivePercent(value, field) {
  requiredNumber(value, field, { min: 0, max: 100 });
  if (!(value > 0)) throw new TypeError(`${field} must be greater than 0`);
  return value;
}

const validActivities = (list, field, limits) => requireList(list, field, { ...limits, noun: "activities" }).map((activity, index) => {
  const path = `${field}[${index}]`;
  requireKnownFields(activity, path, activityProperties);
  return { title: requiredText(activity.title, `${path}.title`, { max: LIMITS.title }), sharePercent: positivePercent(activity.sharePercent, `${path}.sharePercent`) };
});

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const primaryActivities = validActivities(value.primaryActivities, "primaryActivities", LIMITS.primary);
  const supportActivities = validActivities(value.supportActivities, "supportActivities", LIMITS.support);
  requireDistinctText([...primaryActivities, ...supportActivities].map((activity) => activity.title), "activity titles");
  const marginPercent = positivePercent(value.marginPercent, "marginPercent");
  requirePercentageTotal([...primaryActivities, ...supportActivities].map((activity) => activity.sharePercent).concat(marginPercent), "Activity shares and marginPercent");
  const headings = Object.fromEntries(HEADINGS.flatMap((key) => {
    const text = optionalText(value[key], key, { max: LIMITS.heading });
    return text === undefined ? [] : [[key, text]];
  }));
  const given = Object.keys(headings).length;
  if (given && given !== HEADINGS.length) throw new TypeError(`Give all of ${HEADINGS.join(", ")} or none of them`);
  return { ...presentationText(value), primaryActivities, supportActivities, marginPercent, ...headings };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutValueChain(parameters, measureText, options, localize);
  return { body: React.createElement(ValueChainBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
