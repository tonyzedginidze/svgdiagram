import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { StoolBody, layoutStool } from "./framework-stool-pillar-legs-tilted-seat.jsx";

export const id = "framework-stool-pillar-legs-tilted-seat";

// A stool stands on exactly three legs, so the seat rests on all three tops; weaker pillars than minShare of the
// strongest would tip the drawn seat past what reads as a stool.
const LIMITS = Object.freeze({ pillars: { min: 3, max: 3 }, title: 24, description: 64, valueLabel: 20, goal: 32, scoreMax: 1000, minShare: 0.4 });

export const systemInstruction = `Show one goal as the round seat of a solid three-legged stool carried by exactly ${LIMITS.pillars.min} pillars, one per leg. Each leg is as tall as its pillar's value on one shared scale, so the seat tilts toward the weakest pillar against a dashed level ring. Use for three scored supports of one goal: the people, process and technology behind a transformation, the three income sources of a retirement plan, the economic, social and environmental pillars of a sustainability goal, the skills balance of a small team.
Give exactly ${LIMITS.pillars.min} pillars, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what makes that support strong or weak, and a value: its score on the request's scale, greater than 0 and at most scoreMax. Set scoreMax to the top of that scale (such as 5, 10 or 100), at most ${LIMITS.scoreMax}. The smallest value must be at least two fifths of the largest. Take every value and the scale from the request; never invent or estimate a score.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what the values measure, such as Strength or Maturity. goal (1 to ${LIMITS.goal} characters) names what the pillars hold up.
${presentationInstruction("that names the goal and what supports it")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: {
      type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max,
      items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "value"] },
    },
    scoreMax: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.scoreMax },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
  },
  required: ["pillars", "scoreMax", "valueLabel", "goal"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validPillar(pillar, index, scoreMax) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  const value = requiredNumber(pillar.value, `${path}.value`, { min: 0, max: scoreMax });
  if (value === 0) throw new TypeError(`${path}.value must be greater than 0: a leg needs height`);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    value,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const scoreMax = requiredNumber(value.scoreMax, "scoreMax", { min: 0, max: LIMITS.scoreMax });
  if (scoreMax === 0) throw new TypeError("scoreMax must be greater than 0: the top of the request's scale");
  const pillars = requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "pillars" }).map((pillar, index) => validPillar(pillar, index, scoreMax));
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  const values = pillars.map((pillar) => pillar.value);
  if (Math.min(...values) < Math.max(...values) * LIMITS.minShare) {
    throw new TypeError(`The smallest pillar value must be at least two fifths of the largest (${Math.max(...values)}): a shorter leg would tip the seat off the stool`);
  }
  return {
    ...presentationText(value),
    pillars,
    scoreMax,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    goal: requiredText(value.goal, "goal", { max: LIMITS.goal }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStool(parameters, measureText, options, localize);
  return { body: React.createElement(StoolBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
