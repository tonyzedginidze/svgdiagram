import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, descendantTree, familyInstruction, familySchema, flattenTree, foundingUnion, presentationInstruction,
  presentationText, requireEveryPerson, requireObject, validFamily,
} from "svgdiagram-ai/kit";
import { CoupleTreeBody, layoutCoupleTree } from "./family-tree-couple-rails.jsx";

export const id = "family-tree-couple-rails";

const LIMITS = Object.freeze({ people: [3, 20], unions: [1, 8], children: 6, generations: 4 });

export const systemInstruction = `Show a family tree read from the top down: the founding couple in the first generation band, and below them their children, each beside the partner they had children with, and then grandchildren and great-grandchildren, one band per generation. Children hang from their parents' partnership line in the order supplied. It suits a family history, a genealogy summary, a family reunion handout or a lineage in a biography. Use three to twenty people over at most four generations, with at most six children per union. Exactly one union is the founding parent or couple, with no parents of their own in the tree; each later union names someone born into the family and, when known, their partner whose parents are not shown.
${familyInstruction()}
${presentationInstruction("that names the family")}`;

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...familySchema(LIMITS) },
  required: ["people", "unions"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "iconSize", "iconShell", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const family = validFamily(value, LIMITS);
  const entries = flattenTree(descendantTree(family, foundingUnion(family)));
  requireEveryPerson(family, new Set(entries.flatMap((entry) => entry.people.map((person) => person.id))), "the founding couple's descendants and their partners");
  const generations = Math.max(...entries.map((entry) => entry.depth)) + 1;
  if (generations > LIMITS.generations) throw new TypeError(`unions: the tree spans ${generations} generations; show at most ${LIMITS.generations}`);
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCoupleTree(family, measureText, options, localize);
  return {
    body: React.createElement(CoupleTreeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
