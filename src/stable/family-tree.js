import { NODE_ID_PROPERTIES, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "./parameter-validation.js";
import { requiredNumber } from "./chart-parameters.js";

// Family trees: the people, and the partnerships (unions) through which they had children. Couples, generations and
// sibling order derive from the unions, so every family design reads the same contract and differs only in the view it
// draws (descendants, ancestors, or both around one couple).

const NAME_MAX = 28;
const YEAR = Object.freeze({ min: 1, max: 9999 });
const YEAR_SCHEMA = Object.freeze({ type: "integer", minimum: YEAR.min, maximum: YEAR.max });
const ID_MAX = NODE_ID_PROPERTIES.id.maxLength;
const PARENTS = Object.freeze({ min: 1, max: 2 });

const BIRTH_YEAR = Object.freeze({ ...YEAR_SCHEMA, description: "The exact supplied birth year, including the first year of a stated lifespan." });
const DEATH_YEAR = Object.freeze({ ...YEAR_SCHEMA, description: "The exact supplied death year, including the second year of a stated lifespan. Keep it even when vitalStatus is also supplied." });
const VITAL_STATUS = Object.freeze({ type: "string", enum: ["living", "deceased"] });
const DESCRIBED_VITAL_STATUS = Object.freeze({
  ...VITAL_STATUS,
  description: "A living or deceased status confirmed by the request. Omit when unknown. A birth year alone leaves status unknown.",
});

function familyYearFields(explicitYears) {
  return explicitYears ? ["birthYear", "deathYear"] : ["start", "end"];
}

function familyPersonProperties(birth, death, years, explicitYears) {
  return {
    id: NODE_ID_PROPERTIES.id,
    name: { type: "string", minLength: 1, maxLength: NAME_MAX },
    [birth]: explicitYears ? BIRTH_YEAR : YEAR_SCHEMA,
    [death]: explicitYears ? DEATH_YEAR : YEAR_SCHEMA,
    vitalStatus: explicitYears ? DESCRIBED_VITAL_STATUS : VITAL_STATUS,
    ...(years === "required" && { aliveThrough: { ...YEAR_SCHEMA, ...(explicitYears && { description: "The last year the request confirms the person was alive, when no death year is supplied." }) } }),
  };
}

// The people and unions arrays of a family design's response schema. years: "required" makes start (the birth year)
// required on everyone, for designs that place people on a time axis.
export function familySchema({ people, unions, children, years = "optional", explicitYears = false }) {
  const [birth, death] = familyYearFields(explicitYears);
  const idList = (min, max, description) => ({ type: "array", minItems: min, maxItems: max, items: NODE_ID_PROPERTIES.id, ...(explicitYears && { description }) });
  const personProperties = familyPersonProperties(birth, death, years, explicitYears);
  return {
    people: {
      type: "array",
      minItems: people[0],
      maxItems: people[1],
      ...(explicitYears && { description: "Every person in the supplied family, including children with no partners or descendants listed." }),
      items: { type: "object", properties: personProperties, required: ["id", "name", ...(years === "required" ? [birth] : [])], additionalProperties: false },
    },
    unions: {
      type: "array",
      minItems: unions[0],
      maxItems: unions[1],
      items: {
        type: "object",
        properties: {
          parents: idList(PARENTS.min, PARENTS.max, "The supplied parent IDs for this union."),
          children: idList(0, children, "All supplied children of these parents in the stated order, including children with no descendants listed."),
        },
        required: ["parents", "children"],
        additionalProperties: false,
      },
    },
  };
}

export function familyInstruction({ years = "optional", explicitYears = false } = {}) {
  if (!explicitYears) {
    const yearText = years === "required"
      ? "Give start, the year of birth, for every person. Give end, the year of death, only when stated, or aliveThrough, the last year the request confirms the person was alive, when no death year is stated. Omit both when neither is known"
      : "Give start, the year of birth, and end, the year of death, as whole years only when the request states them; omit unknown years";
    return `List the people, each with a short unique id (such as p1, anna or grandpa-joe, 1–${ID_MAX} characters) and their name as the request gives it (1–${NAME_MAX} characters). ${yearText}, and never guess a year. Give vitalStatus as living or deceased only when the request states it; omit it when unknown. List the partnerships as unions: parents names the one or two parents by id, and children names their children by id in the order supplied; never infer birth order. Each person is a parent in at most one union and a child in at most one union, and everyone belongs to a union. Never invent people, names, years or relationships.`;
  }
  const [birth, death] = familyYearFields(explicitYears);
  const yearText = years === "required"
    ? "Every person needs a supplied birth year. When a death year is unknown and a last confirmed year alive is supplied, give that year as aliveThrough."
    : "Omit unknown birth and death years.";
  return `List every person in the requested family, each with a short unique id (such as p1, anna or grandpa-joe, 1–${ID_MAX} characters) and their exact supplied name (1–${NAME_MAX} characters). Copy each supplied birth year to ${birth} and each supplied death year to ${death}. A lifespan written as 1932–2011 gives ${birth}: 1932 and ${death}: 2011. ${yearText} Keep a supplied death year even if vitalStatus is also given. Give vitalStatus only when the request confirms living or deceased. A birth year alone leaves status unknown. Give each recorded parent set as a union, with one or two parent IDs and every stated child ID in the supplied order. Include every listed child, even if they have no partner or descendants. Each person is a parent in at most one union and a child in at most one union, and everyone belongs to a union. Never invent people, years or relationships.`;
}

function optionalYear(value, field) {
  if (value === undefined) return undefined;
  return requiredNumber(value, field, { min: YEAR.min, max: YEAR.max, integer: true });
}

function validIds(value, field, { min, max, byId }) {
  requireList(value, field, { min, max, noun: "person ids" });
  const ids = value.map((id, index) => requiredExactText(id, `${field}[${index}]`, { max: ID_MAX }));
  for (const id of ids) {
    if (!byId.has(id)) throw new TypeError(`${field} names ${id}, which is not a person id`);
  }
  if (new Set(ids).size !== ids.length) throw new TypeError(`${field} names the same person twice`);
  return ids;
}

// Validates people and unions: unique ids, known references, one union per person as a parent and one as a child,
// nobody their own ancestor, and everyone in a union. The result keeps the input's order and shape.
export function validFamily(value, { people: peopleCount, unions: unionCount, children: maxChildren, years = "optional", explicitYears = false }) {
  const [birth, death] = familyYearFields(explicitYears);
  const properties = familyPersonProperties(birth, death, years, explicitYears);
  requireList(value.people, "people", { min: peopleCount[0], max: peopleCount[1], noun: "people" });
  const people = value.people.map((person, index) => {
    const field = `people[${index}]`;
    requireKnownFields(person, field, properties);
    const start = years === "required" ? requiredNumber(person[birth], `${field}.${birth}`, { min: YEAR.min, max: YEAR.max, integer: true }) : optionalYear(person[birth], `${field}.${birth}`);
    const end = optionalYear(person[death], `${field}.${death}`);
    const aliveThrough = years === "required" ? optionalYear(person.aliveThrough, `${field}.aliveThrough`) : undefined;
    const vitalStatus = person.vitalStatus;
    if (vitalStatus !== undefined && !VITAL_STATUS.enum.includes(vitalStatus)) throw new TypeError(`${field}.vitalStatus must be living or deceased`);
    if (vitalStatus === "living" && end !== undefined) throw new TypeError(`${field} cannot be living with a death year`);
    if (start !== undefined && end !== undefined && end < start) throw new TypeError(`${field}.${death} must not be before ${birth}`);
    if (aliveThrough !== undefined && aliveThrough < start) throw new TypeError(`${field}.aliveThrough must not be before ${birth}`);
    if (aliveThrough !== undefined && end !== undefined) throw new TypeError(`${field} must give either ${death} or aliveThrough, not both`);
    return {
      id: requiredExactText(person.id, `${field}.id`, { max: ID_MAX }),
      name: requiredText(person.name, `${field}.name`, { max: NAME_MAX }),
      ...(start !== undefined && { [birth]: start }),
      ...(end !== undefined && { [death]: end }),
      ...(aliveThrough !== undefined && { aliveThrough }),
      ...(vitalStatus !== undefined && { vitalStatus }),
    };
  });
  const byId = new Map();
  for (const person of people) {
    if (byId.has(person.id)) throw new TypeError(`people: the id ${person.id} is used twice; give every person their own id`);
    byId.set(person.id, person);
  }
  requireList(value.unions, "unions", { min: unionCount[0], max: unionCount[1], noun: "unions" });
  const unions = value.unions.map((union, index) => {
    const field = `unions[${index}]`;
    requireKnownFields(union, field, { parents: true, children: true });
    const parents = validIds(union.parents, `${field}.parents`, { ...PARENTS, byId });
    const children = validIds(union.children, `${field}.children`, { min: 0, max: maxChildren, byId });
    const both = parents.find((id) => children.includes(id));
    if (both) throw new TypeError(`${field}: ${both} cannot be a parent and a child of the same union`);
    return { parents, children };
  });
  const index = familyIndex({ people, unions });
  for (const person of people) {
    if (people.length > 1 && !index.childOf.has(person.id) && !index.parentIn.has(person.id)) {
      throw new TypeError(`people: ${person.id} belongs to no union; name them as a parent or a child`);
    }
    const seen = new Set();
    const climb = (id) => {
      const union = index.childOf.get(id);
      if (!union) return;
      for (const parent of union.parents) {
        if (parent === person.id) throw new TypeError(`unions: ${person.id} is their own ancestor; the unions must form a family tree`);
        if (!seen.has(parent)) {
          seen.add(parent);
          climb(parent);
        }
      }
    };
    climb(person.id);
  }
  return { people, unions };
}

function familyIndex({ people, unions }) {
  const byId = new Map(people.map((person) => [person.id, person]));
  const childOf = new Map(), parentIn = new Map();
  unions.forEach((union, at) => {
    for (const id of union.children) {
      if (childOf.has(id)) throw new TypeError(`unions[${at}]: ${id} is already a child of another union; each person has one pair of parents`);
      childOf.set(id, union);
    }
    for (const id of union.parents) {
      if (parentIn.has(id)) throw new TypeError(`unions[${at}]: ${id} is already a parent in another union; this layout draws one partnership per person`);
      parentIn.set(id, union);
    }
  });
  return { byId, childOf, parentIn };
}

// The descendants of union as a tree of household entries: { people, union, depth, children }. people lists the
// union's parents for the first entry and, below it, the person born into the family followed by their partner, who
// must have no parents in the tree (one family line). union is the entry's own partnership, if any.
export function descendantTree(family, union, { depth = 0 } = {}) {
  const index = familyIndex(family);
  const household = (people, own, level) => ({
    people,
    union: own,
    depth: level,
    children: own ? own.children.map((id) => {
      const child = index.byId.get(id), partnership = index.parentIn.get(id);
      const partners = partnership ? partnership.parents.filter((parent) => parent !== id) : [];
      for (const partner of partners) {
        if (index.childOf.has(partner)) throw new TypeError(`unions: ${id} and ${partner} both have parents in the tree; this layout follows one family line, so leave out one partner's parents`);
      }
      return household([child, ...partners.map((partner) => index.byId.get(partner))], partnership, level + 1);
    }) : [],
  });
  return household(union.parents.map((id) => index.byId.get(id)), union, depth);
}

// The single founding union of a descendant tree: the one union none of whose parents has parents in the tree.
export function foundingUnion(family) {
  const index = familyIndex(family);
  const founders = family.unions.filter((union) => union.parents.every((id) => !index.childOf.has(id)));
  if (founders.length !== 1) throw new TypeError(`unions: exactly one union must be the founding couple, with no parents in the tree; found ${founders.length}`);
  return founders[0];
}

// The ancestors of the person with id as a binary tree: { person, depth, parents: [first, second] }, each parent an
// entry or null when the union names only one parent, in the union's order. Siblings are not ancestors.
export function ancestorTree(family, id, { depth = 0 } = {}) {
  const index = familyIndex(family);
  const climb = (personId, level) => {
    const union = index.childOf.get(personId);
    return {
      person: index.byId.get(personId),
      depth: level,
      parents: union ? [0, 1].map((slot) => (union.parents[slot] === undefined ? null : climb(union.parents[slot], level + 1))) : [null, null],
    };
  };
  return climb(id, depth);
}

// Throws unless the drawn view reaches every supplied person, naming the first it leaves out and what the view draws.
export function requireEveryPerson(family, reached, view) {
  const missing = family.people.find((person) => !reached.has(person.id));
  if (missing) throw new TypeError(`people: ${missing.id} is not part of ${view}; leave them out or list only ${view}`);
}

// A lifespan as written in family trees: 1932–2011, 1985– for a living person, –1944 when only the death is known.
export function lifespanText(person, { explicitYears = false } = {}, localize = text => text) {
  const [birth, death] = familyYearFields(explicitYears);
  const { [birth]: start, [death]: end, vitalStatus } = person;
  const dates = start === undefined && end === undefined ? undefined : `${start ?? "?"}–${end ?? (vitalStatus === "living" ? "" : "?")}`;
  const status = vitalStatus === "living" ? localize("Living") : vitalStatus === "deceased" && end === undefined ? localize("Deceased") : undefined;
  return [dates, status].filter(Boolean).join(" · ") || undefined;
}
