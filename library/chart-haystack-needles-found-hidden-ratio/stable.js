import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { HaystackNeedlesBody, layoutHaystackNeedles } from "./chart-haystack-needles-found-hidden-ratio.jsx";

export const id = "chart-haystack-needles-found-hidden-ratio";

const LIMITS = Object.freeze({ stackLabel: 40, label: 32, unit: 28, count: 1e12, needles: 24 });

export const systemInstruction = `Show a needle in a haystack: a haystack tagged with the total number of items searched, cut away to show the relevant items still hidden inside as needles, and a tray holding one solid needle for each found unit and a dashed outline for each unit still hidden, with the hit rate (relevant of total) and find rate (found of relevant) derived from the counts. Use for rare relevant items in a large pool and how many were found: real intrusions among security alerts, strong candidates among applicants, fraudulent payments among transactions, defects among inspected parts.
Give stackLabel, what the haystack holds (1 to ${LIMITS.stackLabel} characters); totalCount, the supplied whole number of items searched; relevantCount, the supplied whole number of relevant items among them, at least 1 and at most totalCount; foundCount, the supplied whole number of relevant items found, from 0 to relevantCount; markValue, the whole number of relevant items one needle stands for, chosen so relevantCount and foundCount both divide by it and relevantCount needs at most ${LIMITS.needles} needles; unit, the plural noun for the relevant items (1 to ${LIMITS.unit} characters, such as fraudulent payments); foundLabel, what the found items are (1 to ${LIMITS.label} characters, such as Flagged by the rules); and hiddenLabel, what the relevant items not found are (1 to ${LIMITS.label} characters, such as Still undetected). Use only supplied counts; never invent, estimate or round them. Rates are derived from the counts.
${presentationInstruction("that names what was searched and what was found")}`;

const countSchema = (description) => ({ type: "integer", minimum: 0, maximum: LIMITS.count, description });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stackLabel: { type: "string", minLength: 1, maxLength: LIMITS.stackLabel, description: "What the haystack holds: the items searched." },
    totalCount: { ...countSchema("Supplied whole number of items searched."), minimum: 1 },
    relevantCount: { ...countSchema("Supplied whole number of relevant items among those searched; at most totalCount."), minimum: 1 },
    foundCount: countSchema("Supplied whole number of relevant items found; at most relevantCount."),
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.count, description: `Relevant items one needle stands for: relevantCount and foundCount divide by it, at most ${LIMITS.needles} needles.` },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for the relevant items." },
    foundLabel: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "What the found relevant items are." },
    hiddenLabel: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "What the relevant items not found are." },
  },
  required: ["stackLabel", "totalCount", "relevantCount", "foundCount", "markValue", "unit", "foundLabel", "hiddenLabel"],
};

export const options = {
  accent: { type: "color", label: "Found needles", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const totalCount = requiredNumber(value.totalCount, "totalCount", { min: 1, max: LIMITS.count, integer: true });
  const relevantCount = requiredNumber(value.relevantCount, "relevantCount", { min: 1, max: totalCount, integer: true });
  const foundCount = requiredNumber(value.foundCount, "foundCount", { min: 0, max: relevantCount, integer: true });
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.count, integer: true });
  [["relevantCount", relevantCount], ["foundCount", foundCount]].forEach(([field, count]) => {
    if (count % markValue !== 0) throw new TypeError(`${field} ${count} is not a whole number of needles at ${markValue} per needle; choose a markValue that divides relevantCount and foundCount`);
  });
  if (relevantCount / markValue > LIMITS.needles) throw new TypeError(`relevantCount ${relevantCount} needs ${relevantCount / markValue} needles at ${markValue} per needle; choose a markValue that gives at most ${LIMITS.needles}`);
  return {
    ...presentationText(value),
    stackLabel: requiredText(value.stackLabel, "stackLabel", { max: LIMITS.stackLabel }),
    totalCount, relevantCount, foundCount, markValue,
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    foundLabel: requiredText(value.foundLabel, "foundLabel", { max: LIMITS.label }),
    hiddenLabel: requiredText(value.hiddenLabel, "hiddenLabel", { max: LIMITS.label }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHaystackNeedles(parameters, measureText, options, localize);
  return { body: React.createElement(HaystackNeedlesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
