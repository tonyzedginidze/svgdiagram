import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ThisOrThatBody, layoutThisOrThat } from "./this-or-that-angled-halves-icon-tags.jsx";

export const id = "this-or-that-angled-halves-icon-tags";
const LIMITS = Object.freeze({ name: 24, tag: 18, minTags: 2, maxTags: 3 });

export const systemInstruction = `Show a quick either-or choice between a left and a right option, each summarized by a name, an icon, and short tags. This suits pets, drinks, places to live, or competing products.
For left and right, give a name of 1 to 24 characters, one icon id of at most 64 characters, and two to three tags of 1 to 18 characters each. Each tag names a defining trait in a short phrase. Traits can describe benefits or tradeoffs; they are not marked as strengths or weaknesses. Put the option the request names first on the left. Use the request's facts and your own knowledge to make the traits specific and informative; never invent numbers, amounts, percentages, prices, or dates. ${presentationInstruction("that poses the choice")}
Icons: for a named product, company, or technology use its thesvg-color logo, choosing the -light variant when available, such as thesvg-color:react-light, thesvg-color:github-light, or thesvg-color:spotify. Otherwise use a fitting Tabler icon such as tabler:cat, tabler:dog, tabler:coffee, tabler:building-skyscraper, or tabler:trees.`;

const sideSchema = {
  type: "object",
  properties: {
    name: { type: "string", minLength: 1, maxLength: LIMITS.name },
    icon: { type: "string", maxLength: 64 },
    tags: { type: "array", minItems: LIMITS.minTags, maxItems: LIMITS.maxTags, items: { type: "string", minLength: 1, maxLength: LIMITS.tag } },
  },
  required: ["name", "icon", "tags"],
};
export const responseSchema = {
  type: "object",
  properties: { ...STABLE_RESPONSE_PROPERTIES, left: sideSchema, right: sideSchema },
  required: ["left", "right"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validSide(side, field) {
  requireObject(side, field);
  requireList(side.tags, `${field}.tags`, { min: LIMITS.minTags, max: LIMITS.maxTags, noun: "tags" });
  return {
    name: requiredText(side.name, `${field}.name`, { max: LIMITS.name }),
    icon: requiredIcon(side.icon, `${field}.icon`),
    tags: side.tags.map((tag, index) => requiredText(tag, `${field}.tags[${index}]`, { max: LIMITS.tag })),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  return { ...presentationText(value), left: validSide(value.left, "left"), right: validSide(value.right, "right") };
}

export function render({ title, subtext, left, right }, { measureText, options, label: localize = englishLabels }) {
  const sides = [left, right];
  const layout = layoutThisOrThat(sides, measureText, options, localize);
  return {
    body: React.createElement(ThisOrThatBody, { sides, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
