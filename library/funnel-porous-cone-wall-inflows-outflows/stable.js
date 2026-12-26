import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctIdentifiers, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PorousConeFunnelBody, layoutPorousConeFunnel } from "./funnel-porous-cone-wall-inflows-outflows.jsx";

export const id = "funnel-porous-cone-wall-inflows-outflows";

// The smallest stage keeps at least 1 / minShareDivisor of the largest, so its collar stays a readable ring at scale; an
// inflow is at most 1 / inflowDivisor of the smaller stage on either side of it, so its slot fits on the wall.
const LIMITS = Object.freeze({
  stages: { min: 3, max: 5 }, flows: { min: 1, max: 4 }, title: 22, label: 24, unit: 14, minShareDivisor: 5, inflowDivisor: 2,
});

export const systemInstruction = `Show a funnel of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as a perforated cone lying on its side, each stage's collar exactly as wide as its supplied whole count, with arrows as wide as their counts on the same scale entering through the wall from above and dropping out of it below between stages: open innovation with outside ideas and out-licensing, talent pipelines with external hires and leavers, customer acquisition with referrals and churn, admissions with transfers in and withdrawals.
Give the unit counted (1 to ${LIMITS.unit} characters, plural, such as projects or people). Give the stages in order, each with a title of 1 to ${LIMITS.title} characters and its supplied count of one or more; the smallest count is at least a fifth of the largest. Give ${LIMITS.flows.min} to ${LIMITS.flows.max} inflows (items joining from outside) and ${LIMITS.flows.min} to ${LIMITS.flows.max} outflows (items leaving, dropped ones included), each naming the exact title of the stage during which it happens (never the last stage, at most one inflow and one outflow per stage), a label of 1 to ${LIMITS.label} characters saying where it comes from or goes, and its supplied count of one or more. Every next stage's count equals the stage's count plus its inflow minus its outflow, and an inflow is at most half of the smaller count on either side of it. Use only counts from the request; never invent, round or balance them.
${presentationInstruction("that names the funnel")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  count: { type: "integer", minimum: 1 },
};
const flowProperties = {
  stage: { type: "string", minLength: 1, maxLength: LIMITS.title },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1 },
};
const flowsSchema = {
  type: "array", minItems: LIMITS.flows.min, maxItems: LIMITS.flows.max,
  items: { type: "object", additionalProperties: false, properties: flowProperties, required: ["stage", "label", "count"] },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count"] },
    },
    inflows: flowsSchema,
    outflows: flowsSchema,
  },
  required: ["unit", "stages", "inflows", "outflows"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

const wholeCount = (value, path) => requiredNumber(value, path, { min: 1, max: Number.MAX_SAFE_INTEGER, integer: true });

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), count: wholeCount(stage.count, `${path}.count`) };
}

function validFlows(value, field, stages) {
  const flows = requireList(value, field, { ...LIMITS.flows, noun: field }).map((flow, index) => {
    const path = `${field}[${index}]`;
    requireObject(flow, path);
    requireKnownFields(flow, path, flowProperties);
    const stage = requiredExactText(flow.stage, `${path}.stage`, { max: LIMITS.title });
    const at = stages.findIndex((candidate) => candidate.title === stage);
    if (at < 0) throw new TypeError(`${path}.stage must be the exact title of one of the stages`);
    if (at === stages.length - 1) throw new TypeError(`${path}.stage cannot be the last stage: a flow happens on the way to the next stage`);
    return { stage, label: requiredText(flow.label, `${path}.label`, { max: LIMITS.label }), count: wholeCount(flow.count, `${path}.count`) };
  });
  requireDistinctIdentifiers(flows.map((flow) => flow.stage), `${field} stages (at most one per stage)`);
  return flows;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const inflows = validFlows(value.inflows, "inflows", stages), outflows = validFlows(value.outflows, "outflows", stages);
  const counts = stages.map((stage) => BigInt(stage.count));
  const largest = counts.reduce((a, b) => (b > a ? b : a)), smallest = counts.reduce((a, b) => (b < a ? b : a));
  if (smallest * BigInt(LIMITS.minShareDivisor) < largest) throw new TypeError(`The smallest stage count must be at least 1/${LIMITS.minShareDivisor} of the largest`);
  stages.slice(0, -1).forEach((stage, index) => {
    const joined = inflows.find((flow) => flow.stage === stage.title), left = outflows.find((flow) => flow.stage === stage.title);
    const expected = counts[index] + BigInt(joined?.count ?? 0) - BigInt(left?.count ?? 0);
    if (expected !== counts[index + 1]) {
      throw new TypeError(`stages[${index + 1}].count must equal ${stage.title}'s count plus its inflow minus its outflow (${expected}); received ${stages[index + 1].count}`);
    }
    const narrower = counts[index] < counts[index + 1] ? counts[index] : counts[index + 1];
    if (joined && BigInt(joined.count) * BigInt(LIMITS.inflowDivisor) > narrower) {
      throw new TypeError(`The inflow during ${stage.title} must be at most 1/${LIMITS.inflowDivisor} of the smaller stage count on either side of it`);
    }
  });
  return { ...presentationText(value), unit, stages, inflows, outflows };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPorousConeFunnel(parameters, measureText, options, localize);
  return { body: React.createElement(PorousConeFunnelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
