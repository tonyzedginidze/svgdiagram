import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { ForkingRoadBody, layoutForkingRoad } from "./decision-forking-road-branches.jsx";

export const id = "decision-forking-road-branches";

const LIMITS = Object.freeze({ options: { min: 2, max: 5 }, title: 28, description: 90, currentLabel: 60 });

export const systemInstruction = `Show ${LIMITS.options.min} to ${LIMITS.options.max} alternative paths from one starting point as a road in perspective forking into equal branch roads, each ending at a signpost card with the option's icon, title and description. Use for strategic options, scenarios, career paths, market entry choices or any set of mutually exclusive alternatives.
Optionally give currentLabel, 1 to ${LIMITS.currentLabel} characters naming the current situation the paths start from. Give the options in the order the request lists them, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what choosing that path involves, and one icon id: a Tabler icon that fits (such as tabler:world, tabler:building-skyscraper, tabler:rocket, tabler:heart-handshake, tabler:briefcase), or the thesvg-color logo of a named product, taking its -light variant when it has one. The branches are drawn equal and imply no ranking or likelihood; never invent numbers, scores or a recommended option.
${presentationInstruction("that names the decision")}`;

const optionProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.currentLabel },
    options: { type: "array", minItems: LIMITS.options.min, maxItems: LIMITS.options.max, items: { type: "object", additionalProperties: false, properties: optionProperties, required: ["title", "description", "icon"] } },
  },
  required: ["options"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validOption(option, index) {
  const path = `options[${index}]`;
  requireKnownFields(option, path, optionProperties);
  return {
    title: requiredText(option.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(option.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(option.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const currentLabel = optionalText(value.currentLabel, "currentLabel", { max: LIMITS.currentLabel });
  const choices = requireList(value.options, "options", { ...LIMITS.options, noun: "options" }).map(validOption);
  requireDistinctText(choices.map((option) => option.title), "option titles");
  return { ...presentationText(value), ...(currentLabel === undefined ? {} : { currentLabel }), options: choices };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutForkingRoad(parameters, measureText, options);
  return { body: React.createElement(ForkingRoadBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
