import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { MirroredSpineBody, layoutMirroredSpine } from "./versus-center-spine-mirrored-values.jsx";

export const id = "versus-center-spine-mirrored-values";

const LIMITS = Object.freeze({ name: 28, attribute: 24, value: 48, minAttributes: 3, maxAttributes: 7 });

export const systemInstruction = `Contrast exactly two options attribute by attribute: a central column names each attribute, and each option's value for it sits on that option's side. Typical attributes are price, speed, setup, support, or ownership.
For each side give the option's name of up to 28 characters and one icon id; put the option the request emphasizes first. Give three to seven attributes, each with a name of up to 24 characters and exactly two values of up to 48 characters each, first for the first option and then for the second: a short phrase, such as "Pay per request" or "Weeks of setup", not a full sentence. Use the facts the request gives and your own knowledge of the options, but take prices, fees, percentages, counts, and dates only from the request; when it gives none, describe the value in words instead (such as "Flat fee per card payment" or "Payouts within days"). ${presentationInstruction("that names the comparison")}
Icons: when a side is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:postgresql, thesvg-color:mongodb-light, thesvg-color:github-light, thesvg-color:aws). Otherwise use a Tabler icon that fits the side (such as tabler:home, tabler:building, tabler:cloud, tabler:server, tabler:user).`;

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
        properties: { name: { type: "string", maxLength: LIMITS.name }, icon: { type: "string", maxLength: 64 } },
        required: ["name", "icon"],
      },
    },
    attributes: {
      type: "array",
      minItems: LIMITS.minAttributes,
      maxItems: LIMITS.maxAttributes,
      items: {
        type: "object",
        properties: {
          name: { type: "string", maxLength: LIMITS.attribute },
          values: { type: "array", minItems: 2, maxItems: 2, items: { type: "string", maxLength: LIMITS.value } },
        },
        required: ["name", "values"],
      },
    },
  },
  required: ["sides", "attributes"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validSide(side, index) {
  const field = `sides[${index}]`;
  requireObject(side, field);
  return { name: requiredText(side.name, `${field}.name`, { max: LIMITS.name }), icon: requiredIcon(side.icon, `${field}.icon`) };
}

function validAttribute(attribute, index) {
  const field = `attributes[${index}]`;
  requireObject(attribute, field);
  requireList(attribute.values, `${field}.values`, { min: 2, max: 2, noun: "values, one per side" });
  return {
    name: requiredText(attribute.name, `${field}.name`, { max: LIMITS.attribute }),
    values: attribute.values.map((value, valueIndex) => requiredText(value, `${field}.values[${valueIndex}]`, { max: LIMITS.value })),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.sides, "sides", { min: 2, max: 2, noun: "options" });
  requireList(value.attributes, "attributes", { min: LIMITS.minAttributes, max: LIMITS.maxAttributes, noun: "attributes" });
  return { ...presentationText(value), sides: value.sides.map(validSide), attributes: value.attributes.map(validAttribute) };
}

export function render({ title, subtext, sides, attributes }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMirroredSpine({ sides, attributes }, measureText, options, localize("VS"));
  return {
    body: React.createElement(MirroredSpineBody, { sides, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
