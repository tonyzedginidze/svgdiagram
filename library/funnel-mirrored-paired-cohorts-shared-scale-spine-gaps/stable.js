import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { MirroredFunnelBody, layoutMirroredFunnel } from "./funnel-mirrored-paired-cohorts-shared-scale-spine-gaps.jsx";

export const id = "funnel-mirrored-paired-cohorts-shared-scale-spine-gaps";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, side: 20, unit: 16 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const count = { type: "integer", minimum: 0 };
const sideProperties = { title: text(LIMITS.side) };
const stageProperties = { title: text(LIMITS.title), left: count, right: count };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: text(LIMITS.unit),
    sides: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: sideProperties, required: ["title"] } },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "left", "right"] } },
  },
  required: ["sides", "stages"],
};

export const systemInstruction = `Show two funnels mirrored on one shared scale: the same three to six ordered stages run down a central spine, the first cohort's bands extend left and the second's extend right, each band exactly as wide as its supplied whole count, such as two A/B test variants, this quarter against last, mobile against desktop visitors, or two regions' hiring pipelines. Give sides as exactly two entries, each with a distinct title of up to ${LIMITS.side} characters naming that cohort in the request's terms; the first is drawn on the left. Give an optional unit of up to ${LIMITS.unit} characters naming what is counted, such as visitors or candidates, only when the request names it. Give each stage a distinct title of up to ${LIMITS.title} characters, in funnel order, with left holding the first cohort's supplied whole count at that stage and right the second cohort's. Within each cohort, counts never increase from one stage to the next; zero is valid and stays an empty band. The drawing derives each stage's share kept from the previous stage for both cohorts and the gap between those shares in percentage points; never supply, round or invent counts, rates or gaps, and never call one side better unless the request says so. ${presentationInstruction("that names the comparison")}`;

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireKnownFields(stage, field, stageProperties);
  return {
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
    left: requiredNumber(stage.left, `${field}.left`, { min: 0, integer: true }),
    right: requiredNumber(stage.right, `${field}.right`, { min: 0, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sides = requireList(value.sides, "sides", { min: 2, max: 2, noun: "sides" }).map((side, index) => {
    requireObject(side, `sides[${index}]`);
    requireKnownFields(side, `sides[${index}]`, sideProperties);
    return { title: requiredText(side.title, `sides[${index}].title`, { max: LIMITS.side }) };
  });
  requireDistinctText(sides.map((side) => side.title), "side titles");
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  for (const key of ["left", "right"]) {
    stages.slice(1).forEach((stage, index) => {
      if (stage[key] > stages[index][key]) throw new TypeError(`stages[${index + 1}].${key} (${stage[key]}) must not exceed the previous stage's ${key} count (${stages[index][key]})`);
    });
  }
  if (!stages[0].left && !stages[0].right) throw new TypeError("At least one cohort needs a first-stage count above zero; two empty funnels have nothing to compare");
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return { ...presentationText(value), ...(unit !== undefined && { unit }), sides, stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMirroredFunnel(parameters, measureText, options, localize);
  return { body: React.createElement(MirroredFunnelBody, { layout, options }), width: layout.width, height: layout.height, text: { title: parameters.title, subtext: parameters.subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
