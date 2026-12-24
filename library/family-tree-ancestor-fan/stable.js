import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, ancestorTree, familyInstruction, familySchema, presentationInstruction, presentationText,
  requireEveryPerson, requireObject, validFamily,
} from "svgdiagram-ai/kit";
import { AncestorFanBody, layoutAncestorFan } from "./family-tree-ancestor-fan.jsx";

export const id = "family-tree-ancestor-fan";

const LIMITS = Object.freeze({ people: [3, 15], unions: [1, 7], children: 1, generations: 3 });

export const systemInstruction = `Show one person's ancestors as a half-circle fan chart: the person at the hinge of the fan, their two parents in the first ring, four grandparents in the second and eight great-grandparents in the outer ring, each parent's line on its own side of the fan. Missing ancestors stay as empty dashed wedges. It suits a genealogy summary, a heritage project, a family history gift or a biography's background. List the person whose ancestry it is first, then their ancestors over one to three generations above them, at most fifteen people; leave out siblings, children and other relatives. Each union has exactly one child, the ancestor or the person it leads to, and lists the father's side first when the request says which parent is which.
${familyInstruction()}
${presentationInstruction("that names the person whose ancestry it shows")}`;

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...familySchema(LIMITS) },
  required: ["people", "unions"],
};

export const options = {
  ...Object.fromEntries(["colors", "palette", "cardFill", "typography", "iconShell"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  lineWeight: LINE_STYLE_OPTIONS.lineWeight,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const family = validFamily(value, LIMITS);
  const reached = new Set();
  const visit = (entry) => {
    if (!entry) return 0;
    reached.add(entry.person.id);
    return Math.max(entry.depth, ...entry.parents.map(visit));
  };
  const generations = visit(ancestorTree(family, family.people[0].id));
  requireEveryPerson(family, reached, `the ancestors of ${family.people[0].id}, the first person`);
  if (generations > LIMITS.generations) throw new TypeError(`unions: the fan reaches ${generations} generations above ${family.people[0].id}; show at most ${LIMITS.generations}`);
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAncestorFan(family, measureText, options, localize);
  return {
    body: React.createElement(AncestorFanBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
