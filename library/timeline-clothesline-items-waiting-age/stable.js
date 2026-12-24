import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
  valueScale,
} from "svgdiagram-ai/kit";
import { ClotheslineBody, DAY_TICKS, layoutClothesline } from "./timeline-clothesline-items-waiting-age.jsx";

export const id = "timeline-clothesline-items-waiting-age";

// Garments hang distinctly only when neighbouring waits differ by at least this share of the drawn day range.
const LIMITS = Object.freeze({ entries: { min: 4, max: 8 }, label: 24, owner: 18, heading: 20, days: 3650, separation: 1 / 30 });

export const systemInstruction = `Show ${LIMITS.entries.min} to ${LIMITS.entries.max} open items left waiting on someone else as garments pegged along a clothesline, each hung at its days waiting on a day axis below, with the ones waiting longer than one follow-up limit hanging bleached. Use for approvals stuck with other teams, vendor or customer replies, unanswered escalations, reviews awaiting a reviewer.
Give a durationLabel of 1 to ${LIMITS.heading} characters naming what the axis shows (such as Days waiting), a targetLabel of 1 to ${LIMITS.heading} characters naming the follow-up limit (such as Chase after), and the target: the limit in days, from 0 to ${LIMITS.days}. An item is past the limit only when its days exceed the target.
Give the entries, each with a label of 1 to ${LIMITS.label} characters naming the waiting item, an owner of 1 to ${LIMITS.owner} characters naming the person or team it waits on, and days: how many days it has waited, from 0 to ${LIMITS.days}. Labels are distinct, and two entries' days differ by at least a thirtieth of the longest wait so their garments hang apart. Take every day count and the limit only from the request; never invent them.
${presentationInstruction("that names what is waiting")}`;

const entryProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  owner: { type: "string", minLength: 1, maxLength: LIMITS.owner },
  days: { type: "number", minimum: 0, maximum: LIMITS.days },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    durationLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    target: { type: "number", minimum: 0, maximum: LIMITS.days },
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["label", "owner", "days"] } },
  },
  required: ["durationLabel", "targetLabel", "target", "entries"],
};

export const options = {
  accent: { type: "color", label: "Garment accent", optional: true },
  ...Object.fromEntries(["typography", "spacing", "cardShape", "cardFill", "borderWeight", "shadow"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validEntry(entry, index) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  return {
    label: requiredText(entry.label, `${path}.label`, { max: LIMITS.label }),
    owner: requiredText(entry.owner, `${path}.owner`, { max: LIMITS.owner }),
    days: requiredNumber(entry.days, `${path}.days`, { min: 0, max: LIMITS.days }),
  };
}

function requireSeparated(entries, target) {
  const scale = valueScale([0, target, ...entries.map((entry) => entry.days)], { ticks: DAY_TICKS });
  const least = (scale.max - scale.min) * LIMITS.separation;
  const sorted = [...entries].sort((a, b) => a.days - b.days);
  sorted.slice(1).forEach((entry, index) => {
    if (entry.days - sorted[index].days < least) {
      throw new TypeError(`entries "${sorted[index].label}" and "${entry.label}" wait ${sorted[index].days} and ${entry.days} days, closer than ${least} days apart, so their garments would hang over each other`);
    }
  });
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map(validEntry);
  requireDistinctText(entries.map((entry) => entry.label), "entry labels");
  const target = requiredNumber(value.target, "target", { min: 0, max: LIMITS.days });
  requireSeparated(entries, target);
  return {
    ...presentationText(value),
    durationLabel: requiredText(value.durationLabel, "durationLabel", { max: LIMITS.heading }),
    targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.heading }),
    target,
    entries,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutClothesline(parameters, measureText, options, localize);
  return { body: React.createElement(ClotheslineBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
