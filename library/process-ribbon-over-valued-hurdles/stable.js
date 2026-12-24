import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { RibbonOverHurdlesBody, layoutRibbonOverHurdles } from "./process-ribbon-over-valued-hurdles.jsx";

export const id = "process-ribbon-over-valued-hurdles";

const LIMITS = Object.freeze({ hurdles: { min: 3, max: 6 }, title: 24, description: 60, valueLabel: 20, goal: 28, scoreMax: 1000 });

export const systemInstruction = `Show ${LIMITS.hurdles.min} to ${LIMITS.hurdles.max} obstacles on the way to one goal as solid hurdles in a row, each as tall as its value on one shared scale, with one thick arrow ribbon climbing over every hurdle and ending at the goal. Use for the obstacles a plan must clear and how hard each one is: product launch risks, transformation obstacles, hiring blockers, adoption barriers.
Give the hurdles in the order they are met, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the obstacle is or how it will be cleared, and a value: the obstacle's score on the request's scale, greater than 0 and at most scoreMax. Set scoreMax to the top of that scale (such as 5, 10 or 100), at most ${LIMITS.scoreMax}. Take every value and the scale from the request; never invent or estimate a score. Hurdles are evenly spaced, so the spacing shows order only, never time.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what the values measure, such as Severity or Effort. goal (1 to ${LIMITS.goal} characters) names what clearing every hurdle reaches.
${presentationInstruction("that names the goal and what stands in its way")}`;

const hurdleProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hurdles: {
      type: "array", minItems: LIMITS.hurdles.min, maxItems: LIMITS.hurdles.max,
      items: { type: "object", additionalProperties: false, properties: hurdleProperties, required: ["title", "description", "value"] },
    },
    scoreMax: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
  },
  required: ["hurdles", "scoreMax", "valueLabel", "goal"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHurdle(hurdle, index, scoreMax) {
  const path = `hurdles[${index}]`;
  requireObject(hurdle, path);
  requireKnownFields(hurdle, path, hurdleProperties);
  const value = requiredNumber(hurdle.value, `${path}.value`, { min: 0, max: scoreMax });
  if (value === 0) throw new TypeError(`${path}.value must be greater than 0: a hurdle needs height`);
  return {
    title: requiredText(hurdle.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(hurdle.description, `${path}.description`, { max: LIMITS.description }),
    value,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const scoreMax = requiredNumber(value.scoreMax, "scoreMax", { min: 0, max: LIMITS.scoreMax });
  if (scoreMax === 0) throw new TypeError("scoreMax must be greater than 0: the top of the request's scale");
  const hurdles = requireList(value.hurdles, "hurdles", { ...LIMITS.hurdles, noun: "hurdles" }).map((hurdle, index) => validHurdle(hurdle, index, scoreMax));
  requireDistinctText(hurdles.map((hurdle) => hurdle.title), "hurdle titles");
  return {
    ...presentationText(value),
    hurdles,
    scoreMax,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    goal: requiredText(value.goal, "goal", { max: LIMITS.goal }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRibbonOverHurdles(parameters, measureText, options, localize);
  return { body: React.createElement(RibbonOverHurdlesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
