import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { StageCurveBody, layoutStageCurve } from "./chart-stage-panels-continuous-curve.jsx";

export const id = "chart-stage-panels-continuous-curve";

const LIMITS = Object.freeze({
  stages: [3, 5],
  attributes: [2, 4],
  stageTitle: 20,
  description: 96,
  attribute: 18,
  attributeValue: 20,
  period: 18,
  heading: 28,
  axisLabel: 18,
  prefix: 3,
  suffix: 12,
});

export const systemInstruction = `Show a multi-stage progression as aligned vertical stage panels over one continuous stage-colored area curve on a shared numeric scale and bottom time axis. It suits product life cycles, SaaS growth stages, campaign lifecycles, adoption curves, and R&D phases. attributes holds ${LIMITS.attributes[0]}–${LIMITS.attributes[1]} distinct shared attribute labels (up to ${LIMITS.attribute} characters each) compared across every stage, such as Sales, Profit, and Competition. stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from left to right. Each stage has title (up to ${LIMITS.stageTitle} characters), icon (a Tabler icon such as tabler:sparkles, tabler:trending-up, tabler:award, or tabler:trending-down, or a thesvg-color logo), description (a concise operating summary up to ${LIMITS.description} characters), values (one short text value up to ${LIMITS.attributeValue} characters per attribute, in the exact order of attributes), value (one finite number on the shared curve scale from the request; never invent numbers), and period (the stage's time span label up to ${LIMITS.period} characters, such as 0-6 months). valueLabel (up to ${LIMITS.heading} characters) names the curve metric, such as Annual sales. xAxis holds label (up to ${LIMITS.axisLabel} characters) naming the horizontal progression axis, such as Time. Optional prefix (up to ${LIMITS.prefix} characters) and suffix (up to ${LIMITS.suffix} characters) preserve supplied curve units; omit unknown units. ${presentationInstruction("that names the lifecycle or staged progression")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stageSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.stageTitle),
    icon: textSchema(48),
    description: textSchema(LIMITS.description),
    values: { type: "array", items: textSchema(LIMITS.attributeValue), minItems: LIMITS.attributes[0], maxItems: LIMITS.attributes[1] },
    value: { type: "number" },
    period: textSchema(LIMITS.period),
  },
  required: ["title", "icon", "description", "values", "value", "period"],
  additionalProperties: false,
};

const xAxisSchema = {
  type: "object",
  properties: { label: textSchema(LIMITS.axisLabel) },
  required: ["label"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    attributes: { type: "array", items: textSchema(LIMITS.attribute), minItems: LIMITS.attributes[0], maxItems: LIMITS.attributes[1] },
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
    valueLabel: textSchema(LIMITS.heading),
    xAxis: xAxisSchema,
    prefix: textSchema(LIMITS.prefix),
    suffix: textSchema(LIMITS.suffix),
  },
  required: ["attributes", "stages", "valueLabel", "xAxis"],
  additionalProperties: false,
};

export const options = {
  cardShape: DESIGN_STYLE_OPTIONS.cardShape,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.attributes, "attributes", { min: LIMITS.attributes[0], max: LIMITS.attributes[1], noun: "attributes" });
  const attributes = v.attributes.map((label, index) => requiredText(label, `attributes[${index}]`, { max: LIMITS.attribute }));
  requireDistinctText(attributes, "attributes");

  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    requireList(stage.values, `${field}.values`, { min: attributes.length, max: attributes.length, noun: "attribute values, one per attribute" });
    return {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.stageTitle }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
      values: stage.values.map((entry, rowIndex) => requiredText(entry, `${field}.values[${rowIndex}]`, { max: LIMITS.attributeValue })),
      value: requiredNumber(stage.value, `${field}.value`),
      period: requiredText(stage.period, `${field}.period`, { max: LIMITS.period }),
    };
  });
  requireDistinctText(stages.map((stage) => stage.title), "stages.title");

  requireObject(v.xAxis, "xAxis");
  requireKnownFields(v.xAxis, "xAxis", xAxisSchema.properties);
  const xAxis = { label: requiredText(v.xAxis.label, "xAxis.label", { max: LIMITS.axisLabel }) };

  const prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.suffix });

  return {
    ...presentationText(v),
    attributes,
    stages,
    valueLabel: requiredText(v.valueLabel, "valueLabel", { max: LIMITS.heading }),
    xAxis,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutStageCurve(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(StageCurveBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
