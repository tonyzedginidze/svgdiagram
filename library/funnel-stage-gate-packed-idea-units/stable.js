import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { StageGateUnitsBody, layoutStageGateUnits } from "./funnel-stage-gate-packed-idea-units.jsx";

export const id = "funnel-stage-gate-packed-idea-units";

// The last count keeps at least 1/minShare of the first, so the narrowest opening still holds one circle on the
// channel's count scale.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, series: { min: 2, max: 3 }, title: 22, gate: 22, name: 20, unit: 16, count: { min: 2, max: 80 }, minShare: 16 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages of one cohort screened through named gates as one horizontal channel that narrows at each gate, holding one packed circle per counted unit. Use it for an R&D or innovation pipeline, startup accelerator intake, grant or proposal review, or a hiring pipeline.
Give unit, the plural noun of what is counted (such as ideas or applications), 1 to ${LIMITS.unit} characters. Give the stages in order, each with a distinct title of 1 to ${LIMITS.title} characters. Give gates, exactly one fewer than the stages: the decision passed between each stage and the next, each with a distinct title of 1 to ${LIMITS.gate} characters.
Counts are supplied whole numbers of the same cohort and never increase from one stage to the next; every stage total is ${LIMITS.count.min} to ${LIMITS.count.max} and the last is at least 1/${LIMITS.minShare} of the first. Either give each stage its value, the count in that stage; or, only when the request splits the units into ${LIMITS.series.min} to ${LIMITS.series.max} kinds, give series instead, each with a distinct name of 1 to ${LIMITS.name} characters and one value per stage in stage order, and leave out every stage value: stage totals and pass rates are derived. Never invent, estimate or round counts.
${presentationInstruction("that names the pipeline")}`;

const stageProperties = { title: { type: "string", minLength: 1, maxLength: LIMITS.title }, value: { type: "integer", minimum: LIMITS.count.min, maximum: LIMITS.count.max } };
const gateProperties = { title: { type: "string", minLength: 1, maxLength: LIMITS.gate } };
const seriesProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  values: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "integer", minimum: 0, maximum: LIMITS.count.max } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title"] } },
    gates: { type: "array", minItems: LIMITS.stages.min - 1, maxItems: LIMITS.stages.max - 1, items: { type: "object", additionalProperties: false, properties: gateProperties, required: ["title"] } },
    series: { type: "array", minItems: LIMITS.series.min, maxItems: LIMITS.series.max, items: { type: "object", additionalProperties: false, properties: seriesProperties, required: ["name", "values"] } },
  },
  required: ["unit", "stages", "gates"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSeries(entry, index, stageCount) {
  const path = `series[${index}]`;
  requireKnownFields(entry, path, seriesProperties);
  const values = requireList(entry.values, `${path}.values`, { min: stageCount, max: stageCount, noun: "values, one per stage" })
    .map((value, at) => requiredNumber(value, `${path}.values[${at}]`, { min: 0, max: LIMITS.count.max, integer: true }));
  values.forEach((value, at) => {
    if (at && value > values[at - 1]) throw new TypeError(`${path}.values must not increase from one stage to the next; preserve the supplied counts`);
  });
  return { name: requiredText(entry.name, `${path}.name`, { max: LIMITS.name }), values };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawStages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" });
  const series = value.series === undefined ? undefined
    : requireList(value.series, "series", { ...LIMITS.series, noun: "series" }).map((entry, index) => validSeries(entry, index, rawStages.length));
  const stages = rawStages.map((stage, index) => {
    const path = `stages[${index}]`;
    requireKnownFields(stage, path, stageProperties);
    const title = requiredText(stage.title, `${path}.title`, { max: LIMITS.title });
    if (series) {
      if (stage.value !== undefined) throw new TypeError(`${path}.value must be left out when series are given; stage totals derive from the series values`);
      return { title };
    }
    return { title, value: requiredNumber(stage.value, `${path}.value`, { ...LIMITS.count, integer: true }) };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  if (series) requireDistinctText(series.map((entry) => entry.name), "series names");
  const totals = stages.map((stage, index) => stage.value ?? series.reduce((sum, entry) => sum + entry.values[index], 0));
  totals.forEach((total, index) => {
    if (total < LIMITS.count.min || total > LIMITS.count.max) throw new TypeError(`stage ${index + 1} totals ${total}; every stage holds ${LIMITS.count.min} to ${LIMITS.count.max} units`);
    if (index && total > totals[index - 1]) throw new TypeError("Stage counts must not increase from one stage to the next; preserve the supplied counts");
  });
  if (totals.at(-1) * LIMITS.minShare < totals[0]) throw new TypeError(`The last stage must keep at least 1/${LIMITS.minShare} of the first stage's count`);
  const gates = requireList(value.gates, "gates", { min: stages.length - 1, max: stages.length - 1, noun: "gates, one between each pair of stages" }).map((gate, index) => {
    requireKnownFields(gate, `gates[${index}]`, gateProperties);
    return { title: requiredText(gate.title, `gates[${index}].title`, { max: LIMITS.gate }) };
  });
  requireDistinctText(gates.map((gate) => gate.title), "gate titles");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), stages, gates, ...(series && { series }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStageGateUnits(parameters, measureText, options, localize);
  return { body: React.createElement(StageGateUnitsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
