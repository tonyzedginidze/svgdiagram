import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { VersusBody, layoutVersus } from "./versus-top-icon-tinted-checklist.jsx";

export const id = "versus-top-icon-tinted-checklist";

export const systemInstruction = `Compare exactly two options side by side, the way a buyer's guide contrasts them.
For each side give its name, one icon id, up to three one- or two-word traits (for both sides or for neither), and two to four points. Each point is one plain sentence about what speaks for that side, since every point is drawn with a check mark: a side's drawback is told as the other side's strength, never as a point of its own. Put the option the request emphasizes first. Make every point specific and informative: use the facts the request gives and your own knowledge of the options to fill in what it leaves out, but never invent numbers, prices, or percentages. ${presentationInstruction("that names the comparison")}
Icons: when a side is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:postgresql, thesvg-color:mongodb-light, thesvg-color:github-light, thesvg-color:stripe). Otherwise use a Tabler icon that fits the side (such as tabler:scale, tabler:shield-check, tabler:bolt, tabler:server, tabler:users).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sides: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: {
        type: "object",
        properties: {
          name: { type: "string", maxLength: 32 },
          icon: { type: "string", maxLength: 64 },
          traits: { type: "array", maxItems: 3, items: { type: "string", maxLength: 18 } },
          points: { type: "array", minItems: 2, maxItems: 4, items: { type: "string", minLength: 8, maxLength: 96 } },
        },
        required: ["name", "icon", "points"],
      },
    },
  },
  required: ["sides"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accents: { type: "colors", count: 2, label: "Accents", optional: true },
};

function validSide(side, index) {
  const field = `sides[${index}]`;
  requireObject(side, field);
  const traits = requireList(side.traits ?? [], `${field}.traits`, { max: 3, noun: "traits" });
  requireList(side.points, `${field}.points`, { min: 2, max: 4, noun: "points" });
  return {
    name: requiredText(side.name, `${field}.name`, { max: 32 }),
    icon: requiredIcon(side.icon, `${field}.icon`),
    traits: traits.map((trait, traitIndex) => requiredText(trait, `${field}.traits[${traitIndex}]`, { max: 18 })),
    points: side.points.map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { min: 8, max: 96 })),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.sides, "sides", { min: 2, max: 2, noun: "options" });
  const sides = value.sides.map(validSide);
  if (sides.some((side) => side.traits.length) && !sides.every((side) => side.traits.length)) throw new TypeError("Give traits for both sides or for neither");
  return { ...presentationText(value), sides };
}

export function render({ title, subtext, sides }, { measureText, options, label }) {
  const layout = layoutVersus(sides, measureText, options, label);
  return {
    body: React.createElement(VersusBody, { sides, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
