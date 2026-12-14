import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, PERSON_SCHEMA, PERSON_INSTRUCTION, validPerson, settlePeople, requireKnownFields, requireList, requiredExactText, requiredText, presentationInstruction, presentationText, requireDistinctText } from "svgdiagram-ai/kit";
import { DualLeadsBody, layoutDualLeads } from "./org-chart-dual-leads-overlapping-report-fields.jsx";

export const id = "org-chart-dual-leads-overlapping-report-fields";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const leaderProperties = { id: text(24), ...PERSON_SCHEMA.properties };
const memberProperties = { ...PERSON_SCHEMA.properties, parents: { type: "array", minItems: 1, maxItems: 2, items: text(24), uniqueItems: true } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES, center: text(26),
  people: { type: "array", minItems: 2, maxItems: 2, items: { ...PERSON_SCHEMA, additionalProperties: false, properties: leaderProperties, required: ["id", "role"] } },
  members: { type: "array", minItems: 3, maxItems: 6, items: { ...PERSON_SCHEMA, additionalProperties: false, properties: memberProperties, required: ["role", "parents"] } },
}, required: ["center", "people", "members"] };
export const systemInstruction = "Show a compact dual-reporting organization with two leaders, each leader's exclusive direct reports, and a shared middle field for people who report directly to both. Useful for a matrix product team, a professional partnership or a jointly managed project. people contains exactly two leaders, each with a distinct exact id up to 24 characters and the shared person fields. members contains three to six direct reports, each with parents containing one or both exact leader ids. There must be one to two people in each of the three membership groups: first leader only, both, second leader only. Preserve every reporting membership and within-group source order; never infer reporting authority from responsibilities or shared project work. center up to 26 names the shared-reporting field in the request's language. " + PERSON_INSTRUCTION + " " + presentationInstruction("that names the dual-reporting organization");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const people = requireList(value.people, "people", { min: 2, max: 2 }).map((person, index) => { const field = `people[${index}]`; requireKnownFields(person, field, leaderProperties); return { id: requiredExactText(person.id, `${field}.id`, { max: 24 }), ...validPerson(person, field) }; });
  if (people[0].id === people[1].id) throw new TypeError("Leader ids must be exactly distinct");
  requireDistinctText(people.map((person) => person.name ?? person.role), "Leader display identities");
  const members = requireList(value.members, "members", { min: 3, max: 6 }).map((member, index) => {
    const field = `members[${index}]`; requireKnownFields(member, field, memberProperties);
    const parents = requireList(member.parents, `${field}.parents`, { min: 1, max: 2 }).map((parent, position) => requiredExactText(parent, `${field}.parents[${position}]`, { max: 24 }));
    if (new Set(parents).size !== parents.length || parents.some((parent) => !people.some(({ id }) => id === parent))) throw new TypeError(`${field}.parents must retain distinct exact leader ids`);
    return { ...validPerson(member, field), parents };
  });
  const groups = [members.filter(({ parents }) => parents.length === 1 && parents[0] === people[0].id), members.filter(({ parents }) => parents.length === 2), members.filter(({ parents }) => parents.length === 1 && parents[0] === people[1].id)];
  if (groups.some((group) => group.length < 1 || group.length > 2)) throw new TypeError("Each exclusive or shared reporting field needs one to two people");
  const settled = settlePeople([...people, ...members]);
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: 26 }), people: settled.slice(0, 2), members: settled.slice(2) };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutDualLeads(parameters, measureText, options);
  return { body: React.createElement(DualLeadsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
