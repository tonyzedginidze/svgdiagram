import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import { StaircaseBody, layoutStaircase } from "./steps-isometric-block-staircase-owned-risers.jsx";

export const id = "steps-isometric-block-staircase-owned-risers";

const LIMITS = Object.freeze({ minLevels: 3, maxLevels: 5, title: 22, description: 64 });

export const systemInstruction =
  `Show ${LIMITS.minLevels} to ${LIMITS.maxLevels} cumulative levels as one solid isometric staircase, listed from the lowest level to the highest. ` +
  "Each level is a block layer resting on the levels below it: its title sits on its tread and its description on its riser. " +
  "Suits maturity models, capability or skill progressions, service tiers and adoption stages where each level keeps what the previous ones established. " +
  `Each level has a title up to ${LIMITS.title} characters naming the level and a description up to ${LIMITS.description} characters saying specifically what reaching that level requires or means. ` +
  "Preserve the supplied order. Step height and depth are schematic: they show order and accumulation, not measured effort, time or value; never invent scores, percentages or dates. " +
  presentationInstruction("that names the progression");

const levelProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: {
      type: "array",
      minItems: LIMITS.minLevels,
      maxItems: LIMITS.maxLevels,
      items: { type: "object", additionalProperties: false, properties: levelProperties, required: ["title", "description"] },
    },
  },
  required: ["levels"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", { min: LIMITS.minLevels, max: LIMITS.maxLevels, noun: "levels" }).map((level, index) => {
    requireKnownFields(level, `levels[${index}]`, levelProperties);
    return {
      title: requiredText(level.title, `levels[${index}].title`, { max: LIMITS.title }),
      description: requiredText(level.description, `levels[${index}].description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(levels.map((level) => level.title), "level titles");
  return { ...presentationText(value), levels };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutStaircase(parameters, measureText, options);
  return {
    body: React.createElement(StaircaseBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
