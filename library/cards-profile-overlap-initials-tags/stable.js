import React from "react";
import { DESIGN_STYLE_OPTIONS, GRID_STYLE_OPTIONS, PERSON_SCHEMA, PERSON_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject, requiredText, settlePeople, validPerson } from "svgdiagram-ai/kit";
import { ProfileCardsBody, layoutProfileCards } from "./cards-profile-overlap-initials-tags.jsx";
export const id = "cards-profile-overlap-initials-tags";
export const systemInstruction = `Show two to eight supplied people as profile cards with overlapping initials or role-icon avatars, supplied roles, optional background descriptions and optional tags. Use for teams, speakers, advisors or project participants, preserving supplied order. Each person has a supplied role up to 36 characters and either a supplied name up to 28 characters or one Tabler role icon when unnamed. Preserve each known name; never invent names or infer missing roles. A named person's avatar shows initials, and an unnamed person's avatar shows the supplied role icon. Independently include a description of their background up to 90 characters only when the request supplies that background; never invent employers, achievements or experience. Independently include zero to three tags up to 16 characters each only for supplied skills, topics, locations or teams. Missing descriptions or tags stay missing. Card positions show a collection, not reporting relationships or ranks. ${presentationInstruction("that names the supplied group")}`;
export const responseSchema = { type: "object", properties: { ...STABLE_RESPONSE_PROPERTIES,
  people: { type: "array", minItems: 2, maxItems: 8, items: { ...PERSON_SCHEMA, properties: { ...PERSON_SCHEMA.properties,
    description: { type: "string", minLength: 1, maxLength: 90 }, tags: { type: "array", maxItems: 3, items: { type: "string", minLength: 1, maxLength: 16 } },
  } } },
}, required: ["people"] };
export const options = { ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => name !== "iconShape")), ...GRID_STYLE_OPTIONS,
  ...PERSON_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true },
};
function validProfile(person, index) {
  const field = `people[${index}]`;
  requireObject(person, field);
  const basic = validPerson(person, field);
  const description = optionalText(person.description, `${field}.description`, { max: 90 });
  if (person.tags !== undefined) requireList(person.tags, `${field}.tags`, { max: 3, noun: "tags" });
  return { ...basic, ...(description !== undefined && { description }), ...(person.tags !== undefined && { tags: person.tags.map((tag, i) => requiredText(tag, `${field}.tags[${i}]`, { max: 16 })) }) };
}
export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.people, "people", { min: 2, max: 8, noun: "people" });
  return { ...presentationText(value), people: settlePeople(value.people.map(validProfile)) };
}
export function render({ title, subtext, people }, { measureText, options }) {
  const layout = layoutProfileCards(people, measureText, options);
  return { body: React.createElement(ProfileCardsBody, { people, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
