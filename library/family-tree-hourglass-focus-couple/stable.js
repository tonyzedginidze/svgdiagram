import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, ancestorTree, descendantTree, familyInstruction, familySchema, flattenTree, presentationInstruction,
  presentationText, requireEveryPerson, requireObject, validFamily,
} from "svgdiagram-ai/kit";
import { HourglassBody, layoutHourglass } from "./family-tree-hourglass-focus-couple.jsx";

export const id = "family-tree-hourglass-focus-couple";

const LIMITS = Object.freeze({ people: [4, 22], unions: [2, 10], children: 5, above: 2, below: 2 });

export const systemInstruction = `Show a family as an hourglass around one couple: the couple in the middle band, each partner's parents and grandparents converging on them from above on their own side, and the couple's children and grandchildren fanning out below, each beside the partner they had children with. It suits a wedding or anniversary family tree, joining two families, a family history centred on one generation, or a genealogy summary. List the central couple's union first, with exactly two parents. Use four to twenty-two people: at most two generations above and two below the couple, with at most five children per union. Ancestor unions have exactly one child, the ancestor they lead to, so leave out aunts, uncles and cousins; each union below the couple names a descendant and, when known, their partner whose parents are not shown.
${familyInstruction()}
${presentationInstruction("that names the couple or the families they join")}`;

export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...familySchema(LIMITS) },
  required: ["people", "unions"],
};

export const options = {
  ...Object.fromEntries(["typography", "iconShell", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const family = validFamily(value, LIMITS);
  const focus = family.unions[0];
  if (focus.parents.length !== 2) throw new TypeError("unions[0] must be the central couple, with exactly two parents");
  const reached = new Set();
  const climb = (entry) => {
    if (!entry) return 0;
    reached.add(entry.person.id);
    return Math.max(entry.depth, ...entry.parents.map(climb));
  };
  const above = Math.max(...focus.parents.map((id) => climb(ancestorTree(family, id))));
  const households = flattenTree(descendantTree(family, focus));
  households.forEach((household) => household.people.forEach((person) => reached.add(person.id)));
  requireEveryPerson(family, reached, "the central couple's ancestors and descendants");
  if (above > LIMITS.above) throw new TypeError(`unions: the tree reaches ${above} generations above the central couple; show at most ${LIMITS.above}`);
  const below = Math.max(...households.map((household) => household.depth));
  if (below > LIMITS.below) throw new TypeError(`unions: the tree reaches ${below} generations below the central couple; show at most ${LIMITS.below}`);
  return { ...presentationText(value), ...family };
}

export function render({ title, subtext, ...family }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHourglass(family, measureText, options, localize);
  return {
    body: React.createElement(HourglassBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
