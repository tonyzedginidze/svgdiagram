import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FishSchoolBody, layoutFishSchool } from "./chart-unit-fish-school-versus-rival.jsx";

export const id = "chart-unit-fish-school-versus-rival";

const LIMITS = Object.freeze({ fish: { min: 20, max: 120 }, name: 32, unit: 20, description: 90, markValue: 1e9 });

export const systemInstruction = `Show many small players facing one large rival as a unit chart: the many are a school of identical small fish, each standing for the same whole number of members, arranged in the silhouette of one big fish that faces a single larger fish, the rival. Use for strength in numbers: independent shops against a chain, open-source contributors against a vendor, small investors against an institution, member unions against an employer.
Give left, the many: its name of 1 to ${LIMITS.name} characters, count, the supplied whole number of members, unit, the plural noun for those members (1 to ${LIMITS.unit} characters, such as shops or contributors), markValue, the whole number of members one fish stands for, chosen so count divided by markValue is a whole number from ${LIMITS.fish.min} to ${LIMITS.fish.max}, and optionally a description of 1 to ${LIMITS.description} characters. Give right, the rival: its name of 1 to ${LIMITS.name} characters and optionally a description of 1 to ${LIMITS.description} characters. Use only the supplied count; never invent, estimate or round it. The rival's size and the outline are schematic, never a quantity.
${presentationInstruction("that names the many and their rival")}`;

const leftProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  count: { type: "integer", minimum: LIMITS.fish.min, description: "Supplied whole number of members." },
  unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for the members." },
  markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Members one fish stands for; count / markValue is a whole number from ${LIMITS.fish.min} to ${LIMITS.fish.max}.` },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const rightProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    left: { type: "object", additionalProperties: false, properties: leftProperties, required: ["name", "count", "unit", "markValue"] },
    right: { type: "object", additionalProperties: false, properties: rightProperties, required: ["name"] },
  },
  required: ["left", "right"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

const described = (side, path) => {
  const description = optionalText(side.description, `${path}.description`, { max: LIMITS.description });
  return description === undefined ? {} : { description };
};

function validLeft(left) {
  requireKnownFields(left, "left", leftProperties);
  const count = requiredNumber(left.count, "left.count", { min: LIMITS.fish.min, integer: true });
  const markValue = requiredNumber(left.markValue, "left.markValue", { min: 1, max: LIMITS.markValue, integer: true });
  if (count % markValue) throw new TypeError(`left.count ${count} is not a whole number of fish at ${markValue} per fish; choose a markValue that divides it exactly`);
  const fish = count / markValue;
  if (fish < LIMITS.fish.min || fish > LIMITS.fish.max) throw new TypeError(`left.count / left.markValue gives ${fish} fish; choose a markValue that gives ${LIMITS.fish.min} to ${LIMITS.fish.max}`);
  return {
    name: requiredText(left.name, "left.name", { max: LIMITS.name }), count, unit: requiredText(left.unit, "left.unit", { max: LIMITS.unit }), markValue, ...described(left, "left"),
  };
}

function validRight(right) {
  requireKnownFields(right, "right", rightProperties);
  return { name: requiredText(right.name, "right.name", { max: LIMITS.name }), ...described(right, "right") };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const left = validLeft(value.left), right = validRight(value.right);
  requireDistinctText([left.name, right.name], "side names");
  return { ...presentationText(value), left, right };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFishSchool(parameters, measureText, options, localize);
  return { body: React.createElement(FishSchoolBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
