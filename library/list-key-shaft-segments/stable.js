import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { KeyShaftBody, layoutKeyShaft } from "./list-key-shaft-segments.jsx";

export const id = "list-key-shaft-segments";

const LIMITS = Object.freeze({ entries: { min: 3, max: 6 }, goal: 60, title: 26, description: 90 });

export const systemInstruction = `Show ${LIMITS.entries.min} to ${LIMITS.entries.max} numbered factors as the segments of a key's blade, each segment holding an icon and its number and ending in a tooth, with the goal they unlock written in the key's round bow and each factor's title and description on a leader, alternating above and below the blade. Use for keys to success, critical success factors, the conditions that unlock a result, or the essentials behind a launch, a hire, a deal or a habit.
Give the goal (1 to ${LIMITS.goal} characters) and the factors in order from the bow to the tip, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the factor requires, and one icon id: a Tabler icon that fits (such as tabler:target, tabler:users, tabler:chart-line, tabler:shield-check, tabler:bulb, tabler:clock) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent numbers.
${presentationInstruction("that names what the factors unlock")}`;

const entryProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["title", "description", "icon"] } },
  },
  required: ["goal", "entries"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validEntry(entry, index) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  return {
    title: requiredText(entry.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(entry.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(entry.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const goal = requiredText(value.goal, "goal", { max: LIMITS.goal });
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map(validEntry);
  requireDistinctText(entries.map((entry) => entry.title), "entry titles");
  return { ...presentationText(value), goal, entries };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutKeyShaft(parameters, measureText, options);
  return { body: React.createElement(KeyShaftBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
