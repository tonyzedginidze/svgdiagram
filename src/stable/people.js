import { optionalText, requiredIcon, requiredText } from "./parameter-validation.js";

// People in org charts and profile cards.

// A person in an org chart holds a role and, when the request names people, a name shown with its initials; without
// names the badge shows an icon for the role instead.
const PERSON_TEXT = Object.freeze({ name: 28, role: 36 });

export const PERSON_PROPERTIES = Object.freeze({
  name: Object.freeze({ type: "string", minLength: 1, maxLength: PERSON_TEXT.name }),
  role: Object.freeze({ type: "string", minLength: 1, maxLength: PERSON_TEXT.role }),
  icon: Object.freeze({ type: "string", minLength: 1, maxLength: 64 }),
});

export const PERSON_SCHEMA = Object.freeze({
  type: "object",
  properties: PERSON_PROPERTIES,
  required: ["role"],
  anyOf: [{ required: ["name"] }, { required: ["icon"] }],
});

export const PERSON_INSTRUCTION = `Give every person a role: a job title such as Head of Design, Backend Engineer, or Account Executive. Give a name only when the request names that person; never invent names. For each unnamed person, give one Tabler icon id for the role instead (such as tabler:code, tabler:palette, tabler:chart-bar, tabler:headset, tabler:briefcase, tabler:speakerphone, tabler:coin, tabler:shield-check).`;

export function validPerson(value, field, { requireRole = true } = {}) {
  const name = optionalText(value.name, `${field}.name`, { max: PERSON_TEXT.name });
  const icon = optionalText(value.icon, `${field}.icon`, { max: 64 });
  const role = (requireRole || name === undefined ? requiredText : optionalText)(value.role, `${field}.role`, { max: PERSON_TEXT.role });
  return {
    ...(name !== undefined && { name }),
    ...(role !== undefined && { role }),
    ...(icon !== undefined && { icon: requiredIcon(icon, `${field}.icon`) }),
  };
}

export function settlePeople(people) {
  return people.map((person, index) => {
    if (person.name !== undefined) {
      const { icon, ...named } = person;
      return named;
    }
    if (person.icon === undefined) throw new TypeError(`An unnamed person needs an icon for the role; person ${index + 1} has none`);
    return person;
  });
}

// The avatar content for a person: the name, shown as its initials, when named, the role icon otherwise.
export function personAvatar(person) {
  return person.name !== undefined ? { name: person.name } : { icon: person.icon };
}

// A card's text: the name over the role, or the role alone.
export function personText(person) {
  return person.name !== undefined ? { title: person.name, description: person.role } : { title: person.role };
}
