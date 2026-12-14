import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { SignpostBody, layoutSignpost } from "./decision-signpost-arrow-boards.jsx";

export const id = "decision-signpost-arrow-boards";

const POSITIONS = Object.freeze(["left", "right"]);
const LIMITS = Object.freeze({ entries: { min: 3, max: 6 }, title: 22, description: 90 });

export const systemInstruction = `Show ${LIMITS.entries.min} to ${LIMITS.entries.max} entries as arrow boards stacked down a signpost, top to bottom in the order supplied, each board carrying its title and pointing left or right, with the entry's number and description beside the board's tip. Use for the options of a decision, next steps, destinations of a strategy, paths a team can take, or directions for a programme.
Give the entries in order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the entry is or leads to, and optionally a position of left or right for the way its board points; give a position for every entry or for none, and with none the boards alternate starting to the right. Never invent numbers.
${presentationInstruction("that names the decision or destination")}`;

const entryProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  position: { type: "string", enum: POSITIONS },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["title", "description"] } },
  },
  required: ["entries"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validEntry(entry, index) {
  const path = `entries[${index}]`;
  requireKnownFields(entry, path, entryProperties);
  return {
    title: requiredText(entry.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(entry.description, `${path}.description`, { max: LIMITS.description }),
    ...(entry.position !== undefined && { position: requireChoice(entry.position, `${path}.position`, POSITIONS) }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" }).map(validEntry);
  requireAllOrNone(entries, "position", "Give a position for every entry or for none");
  requireDistinctText(entries.map((entry) => entry.title), "entry titles");
  return { ...presentationText(value), entries };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSignpost(parameters, measureText, options);
  return { body: React.createElement(SignpostBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
