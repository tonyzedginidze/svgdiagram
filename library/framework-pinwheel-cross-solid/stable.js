import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PinwheelCrossBody, layoutPinwheelCross } from "./framework-pinwheel-cross-solid.jsx";

export const id = "framework-pinwheel-cross-solid";

const LIMITS = Object.freeze({ pillars: 4, title: 24, description: 84, valueLabel: 40 });

export const systemInstruction = `Show exactly four pillars of one framework as a solid plus-shaped cross split into four interlocking L-shaped pieces around a shared center post, one piece per pillar, each numbered on its top with a leader to its label beside the cross, two labels on each side. It suits the four pillars of a strategy, the four dimensions of a readiness or maturity assessment, the four focus areas of an operating model or the four commitments of a sustainability program.
Give exactly ${LIMITS.pillars} pillars in the supplied sequence. Keep the first, second, third, and fourth entries in that exact order. The drawing numbers them and places them clockwise from the top left. Each has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that pillar covers and where it stands, and one icon id: a Tabler icon that fits (such as tabler:users, tabler:database, tabler:server, tabler:route, tabler:target, tabler:leaf, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one.
When the request gives every pillar a score on one common scale, give its supplied value from 0 to the shared maximum. Give axis with maximum (the highest possible score, such as 5 or 100) and a label of 1 to ${LIMITS.valueLabel} characters naming what the score measures. With no supplied scores, omit axis and omit value from every pillar. Never invent or estimate a score. Without values every piece stands at the same schematic height. Piece positions imply no rank or sequence.
${presentationInstruction("that names the framework and, with scores, what is scored")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: { type: "number", minimum: 0, description: "The supplied score from 0 to axis.maximum, drawn as the piece's exact height. Omit for every pillar when the framework has no supplied scores." },
};

const axisProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  maximum: { type: "number", exclusiveMinimum: 0, description: "The highest possible score on the shared axis, the center post's height." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    axis: {
      type: "object", additionalProperties: false, properties: axisProperties, required: ["label", "maximum"],
      description: "The named common score axis. Omit the entire axis when the framework has no supplied scores.",
    },
    pillars: {
      type: "array", minItems: LIMITS.pillars, maxItems: LIMITS.pillars,
      items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${path}.icon`),
    ...(pillar.value !== undefined && { value: requiredNumber(pillar.value, `${path}.value`, { min: 0 }) }),
  };
}

function validAxis(axis, pillars) {
  if (pillars[0].value === undefined) {
    if (axis !== undefined) throw new TypeError("Give axis only with values for every pillar");
    return undefined;
  }
  requireObject(axis, "axis");
  requireKnownFields(axis, "axis", axisProperties);
  const maximum = requiredNumber(axis.maximum, "axis.maximum", { min: 0 });
  if (maximum === 0) throw new TypeError("axis.maximum must be greater than 0");
  pillars.forEach((pillar, index) => {
    if (pillar.value > maximum) throw new TypeError(`pillars[${index}].value must be at most axis.maximum, ${maximum}`);
  });
  return { label: requiredText(axis.label, "axis.label", { max: LIMITS.valueLabel }), maximum };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  requireAllOrNone(pillars, "value", "Give a value for every pillar or for none");
  const axis = validAxis(value.axis, pillars);
  return { ...presentationText(value), ...(axis && { axis }), pillars };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPinwheelCross(parameters, measureText, options, localize);
  return { body: React.createElement(PinwheelCrossBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
