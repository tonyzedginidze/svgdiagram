import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, descendantTree, familyInstruction, familySchema, flattenTree, foundingUnion, presentationInstruction,
  presentationText, requireEveryPerson, requireObject, validFamily,
} from "svgdiagram-ai/kit";
import { LifespanTreeBody, layoutLifespanTree } from "./family-tree-lifespan-timeline.jsx";

export const id = "family-tree-lifespan-timeline";

const LIMITS = Object.freeze({ people: [3, 18], unions: [1, 8], children: 6, generations: 4, years: "required" });

export const systemInstruction = `Show a family tree on a shared timeline: one row per person with a bar from birth to death or to the last year confirmed alive, or a birth point alone when no later year is known. Partners sit beside each other and children are indented under their parents. A line drops from a documented parent's bar at each child's birth year, so that year must fall within at least one parent's supplied lifespan or confirmed-alive interval. It suits a family history, a dynasty or royal line, a biography's family background, or a genealogy report. Use three to eighteen people over at most four generations, with at most six children per union. Exactly one union is the founding parent or couple, with no parents of their own in the tree; each later union names someone born into the family and, when known, their partner whose parents are not shown.
${familyInstruction({ years: "required" })}
${presentationInstruction("that names the family")}`;

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...familySchema(LIMITS) },
  required: ["people", "unions"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const family = validFamily(value, LIMITS);
  const households = flattenTree(descendantTree(family, foundingUnion(family)));
  requireEveryPerson(family, new Set(households.flatMap((household) => household.people.map((person) => person.id))), "the founding couple's descendants and their partners");
  const generations = Math.max(...households.map((household) => household.depth)) + 1;
  if (generations > LIMITS.generations) throw new TypeError(`unions: the tree spans ${generations} generations; show at most ${LIMITS.generations}`);
  for (const household of households) {
    for (const child of household.children) {
      const born = child.people[0].start;
      const parent = household.people.find((person) => person.start >= born);
      if (parent) throw new TypeError(`people: ${child.people[0].id} is born in ${born}, not after their parent ${parent.id}; check the years`);
      if (!household.people.some((person) => (person.end ?? person.aliveThrough ?? person.start) >= born)) throw new TypeError(`people: ${child.people[0].id}'s birth year must fall within at least one parent's documented lifespan or confirmed-alive interval`);
    }
  }
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLifespanTree(family, measureText, options, localize);
  return {
    body: React.createElement(LifespanTreeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
