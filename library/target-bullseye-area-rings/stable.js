import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { BULLSEYE_MIN_BAND_SHARE, BullseyeBody, layoutBullseye } from "./target-bullseye-area-rings.jsx";

export const id = "target-bullseye-area-rings";

const LIMITS = Object.freeze({ levels: { min: 2, max: 5 }, title: 24, description: 64, prefix: 3, suffix: 8, value: 1e12 });
// The innermost ring keeps at least this share of the outermost one's area, so it stays wide enough to read.
const SMALLEST_SHARE = 1 / 30;

export const systemInstruction = `Show nested levels narrowing to a core as a target bullseye with a dart in the center and each level's value and explanation beside it. The area enclosed by each ring, including any inner levels, is proportional to that level's value. Use for total, serviceable and obtainable market (TAM, SAM, SOM), audience funnels from population to buyers, or any measured set narrowing to the subset that matters most.
Give ${LIMITS.levels.min} to ${LIMITS.levels.max} levels from the outermost to the core, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying what the level contains, and value, the supplied size of that level as a positive number. Each level is contained in the one before it, so values strictly decrease from outer to inner, adjacent rings must be visibly distinct, and the core is at least a thirtieth of the outermost. Give prefix (up to ${LIMITS.prefix} characters, such as $) and suffix (up to ${LIMITS.suffix} characters, such as B or % or users) when the values have them. Use only supplied values; never invent, estimate or round them.
${presentationInstruction("that names what narrows")}`;

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", maxLength: LIMITS.prefix },
    suffix: { type: "string", maxLength: LIMITS.suffix },
    levels: {
      type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max,
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["title", "description", "value"] },
    },
  },
  required: ["levels"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLevel(level, index) {
  const path = `levels[${index}]`;
  requireKnownFields(level, path, levelProperties);
  const value = requiredNumber(level.value, `${path}.value`, { min: 0, max: LIMITS.value });
  if (value <= 0) throw new TypeError(`${path}.value must be above 0`);
  return { title: requiredText(level.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(level.description, `${path}.description`, { max: LIMITS.description }), value };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { ...LIMITS.levels, noun: "levels" }).map(validLevel);
  requireDistinctText(levels.map((level) => level.title), "level titles");
  const outerValue = levels[0].value;
  const relativeRadii = levels.map(({ value }) => Math.sqrt(value / outerValue));
  relativeRadii.slice(1).forEach((radius, index) => {
    if (relativeRadii[index] - radius < BULLSEYE_MIN_BAND_SHARE) {
      throw new TypeError(`levels[${index + 1}].value must be sufficiently smaller than the preceding level to leave a visible ring at true area scale`);
    }
  });
  if (levels.at(-1).value < levels[0].value * SMALLEST_SHARE) throw new TypeError("The core level must be at least a thirtieth of the outermost level");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), levels };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBullseye(parameters, measureText, options, localize);
  return { body: React.createElement(BullseyeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
