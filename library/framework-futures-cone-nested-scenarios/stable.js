import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { FuturesConeBody, layoutFuturesCone } from "./framework-futures-cone-nested-scenarios.jsx";

export const id = "framework-futures-cone-nested-scenarios";

const LIMITS = Object.freeze({ scenarios: { min: 3, max: 5 }, title: 24, description: 80, time: 24 });

export const systemInstruction = `Show a futures cone: one solid cone opening from now to a horizon, its mouth divided into ${LIMITS.scenarios.min} to ${LIMITS.scenarios.max} nested rings of scenario classes from the narrowest range of outcomes to the widest, with an optional preferred scenario drawn as an offset highlighted ring inside them and a time axis from now to the horizon. Use for strategy scenarios, market and demand forecasts, technology outlooks, workforce or capacity planning, and policy foresight.
Give start, the now label, and end, the horizon label, as time labels of 1 to ${LIMITS.time} characters written as the request states them (Today, 2026, Q4 2030); never invent a date. Give the scenarios from the innermost, narrowest class (such as projected or most likely) to the outermost, widest one (such as possible), each with a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that class of future means for the request's subject. Give preferred, with the same title and description limits, only when the request names a desired or target future. Ring widths are schematic and show nesting order only, never probability or size; never invent numbers.
${presentationInstruction("that names the subject and its horizon")}`;

const textProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    start: { type: "string", minLength: 1, maxLength: LIMITS.time },
    end: { type: "string", minLength: 1, maxLength: LIMITS.time },
    scenarios: { type: "array", minItems: LIMITS.scenarios.min, maxItems: LIMITS.scenarios.max, items: { type: "object", additionalProperties: false, properties: textProperties, required: ["title", "description"] } },
    preferred: { type: "object", additionalProperties: false, properties: textProperties, required: ["title", "description"] },
  },
  required: ["start", "end", "scenarios"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validEntry(entry, path) {
  requireObject(entry, path);
  requireKnownFields(entry, path, textProperties);
  return { title: requiredText(entry.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(entry.description, `${path}.description`, { max: LIMITS.description }) };
}

function validTime(value, field) {
  requiredText(value, field, { max: LIMITS.time });
  return optionalTimeLabel(value, field, { max: LIMITS.time });
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const scenarios = requireList(value.scenarios, "scenarios", { ...LIMITS.scenarios, noun: "scenarios" }).map((scenario, index) => validEntry(scenario, `scenarios[${index}]`));
  const preferred = value.preferred === undefined ? undefined : validEntry(value.preferred, "preferred");
  requireDistinctText([...scenarios.map((scenario) => scenario.title), ...(preferred ? [preferred.title] : [])], "scenario titles");
  return {
    ...presentationText(value), start: validTime(value.start, "start"), end: validTime(value.end, "end"), scenarios, ...(preferred && { preferred }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFuturesCone(parameters, measureText, options, localize);
  return { body: React.createElement(FuturesConeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
