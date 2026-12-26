import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { AcronymLettersBody, initialOf, layoutAcronymLetters } from "./framework-acronym-extruded-letters.jsx";

export const id = "framework-acronym-extruded-letters";

const LIMITS = Object.freeze({ letters: { min: 3, max: 6 }, title: 16, description: 90 });
const INITIAL = /^\p{Script=Latin}$/u;

export const systemInstruction = `Show an acronym framework of ${LIMITS.letters.min} to ${LIMITS.letters.max} terms as a row of solid letter columns that spell it, each column the initial of its term, with the term and its description above it. Use for frameworks named by their parts' initials: PESTLE or PESTEL, AIDA, SMART goals, VRIO, the 4Ps, SWOT read as four terms, or an organization's own values acronym.
Give the letters in spelling order, each with a title of 1 to ${LIMITS.title} characters that is the term itself and starts with its letter of the acronym (one Latin letter, including accented letters), and a description of 1 to ${LIMITS.description} characters saying specifically what that term covers for the request's subject. Equal columns show membership and order only, never weight or rank; never invent numbers.
${presentationInstruction("that names the framework and its subject")}`;

const letterProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    letters: { type: "array", minItems: LIMITS.letters.min, maxItems: LIMITS.letters.max, items: { type: "object", additionalProperties: false, properties: letterProperties, required: ["title", "description"] } },
  },
  required: ["letters"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLetter(letter, index) {
  const path = `letters[${index}]`;
  requireKnownFields(letter, path, letterProperties);
  const title = requiredText(letter.title, `${path}.title`, { max: LIMITS.title });
  if (!INITIAL.test(initialOf(title))) throw new TypeError(`${path}.title must start with one Latin acronym letter`);
  return { title, description: requiredText(letter.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const letters = requireList(value.letters, "letters", { ...LIMITS.letters, noun: "letters" }).map(validLetter);
  requireDistinctText(letters.map((letter) => letter.title), "letter titles");
  return { ...presentationText(value), letters };
}

export function render(parameters, { measureText, glyphContours, options }) {
  const layout = layoutAcronymLetters(parameters, { measureText, glyphContours }, options);
  return { body: React.createElement(AcronymLettersBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
