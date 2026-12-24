import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { HorizontalConeDiscsBody, layoutHorizontalConeDiscs } from "./funnel-horizontal-cone-discs.jsx";

export const id = "funnel-horizontal-cone-discs";

const LIMITS = Object.freeze({
  stages: [4, 6],
  anchorTitle: 22,
  anchorDescription: 84,
  stageTitle: 22,
  stageDescription: 76,
  unit: 10,
  minValueRatio: 0.015,
});

export const systemInstruction = `Show a progressive expansion or scaling funnel of ${LIMITS.stages[0]}–${LIMITS.stages[1]} stages as a horizontal 3D perspective cone sliced by elliptical cross-section discs from a left starting premise to a right outcome, with alternating above and below detail cards. It suits revenue expansion, market reach scaling, platform adoption waves, and compounding growth progressions. subject holds the left apex anchor with title (up to ${LIMITS.anchorTitle} characters) and description (up to ${LIMITS.anchorDescription} characters). outcome holds the right wide-mouth anchor with title (up to ${LIMITS.anchorTitle} characters) and description (up to ${LIMITS.anchorDescription} characters). stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from smallest (left) to largest (right), each with title (up to ${LIMITS.stageTitle} characters), description (up to ${LIMITS.stageDescription} characters), icon (a Tabler icon such as tabler:seedling, tabler:rocket, tabler:users, tabler:building, tabler:world, or tabler:chart-arrows-vertical), and optional numeric value (positive and non-decreasing; supply value on every stage or on none, and never invent numbers not present in the request). Optional prefix and suffix format supplied values (such as "$" and "M"). ${presentationInstruction("that names the expansion funnel")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const anchorSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.anchorTitle),
    description: textSchema(LIMITS.anchorDescription),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

const stageSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.stageTitle),
    description: textSchema(LIMITS.stageDescription),
    icon: textSchema(48),
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    subject: anchorSchema,
    outcome: anchorSchema,
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
    prefix: { type: "string", maxLength: LIMITS.unit },
    suffix: { type: "string", maxLength: LIMITS.unit },
  },
  required: ["subject", "outcome", "stages"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validateAnchor(anchor, field) {
  requireObject(anchor, field);
  requireKnownFields(anchor, field, anchorSchema.properties);
  return {
    title: requiredText(anchor.title, `${field}.title`, { max: LIMITS.anchorTitle }),
    description: requiredText(anchor.description, `${field}.description`, { max: LIMITS.anchorDescription }),
  };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  const subject = validateAnchor(v.subject, "subject");
  const outcome = validateAnchor(v.outcome, "outcome");
  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "funnel stages" });

  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    const out = {
      title: requiredText(stage.title, `${field}.title`, { max: LIMITS.stageTitle }),
      description: requiredText(stage.description, `${field}.description`, { max: LIMITS.stageDescription }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
    if (stage.value !== undefined) {
      out.value = requiredNumber(stage.value, `${field}.value`, { positive: true });
    }
    return out;
  });

  requireAllOrNone(stages, "value", "stages[].value must be supplied for every stage or for none");
  const hasValues = stages[0].value !== undefined;
  if (hasValues) {
    for (let i = 1; i < stages.length; i += 1) {
      if (stages[i].value < stages[i - 1].value) {
        throw new TypeError(`stages[${i}].value (${stages[i].value}) must be at least stages[${i - 1}].value (${stages[i - 1].value}) for an expanding cone`);
      }
    }
    const maxVal = stages.at(-1).value;
    if (stages[0].value / maxVal < LIMITS.minValueRatio) {
      throw new TypeError(`stages[0].value (${stages[0].value}) is too small relative to stages[${stages.length - 1}].value (${maxVal}) to draw as a distinct area-scaled disc`);
    }
  }

  requireDistinctText(stages.map((s) => s.title), "stages.title");

  const prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.unit });
  const suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.unit });
  if ((prefix !== undefined || suffix !== undefined) && !hasValues) {
    throw new TypeError("prefix and suffix require stages[].value to be supplied");
  }

  const out = {
    ...presentationText(v),
    subject,
    outcome,
    stages,
  };
  if (prefix !== undefined) out.prefix = prefix;
  if (suffix !== undefined) out.suffix = suffix;
  return out;
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutHorizontalConeDiscs(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(HorizontalConeDiscsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
