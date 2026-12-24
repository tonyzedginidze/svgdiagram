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
import { ZigzagMilestoneConesBody, layoutZigzagMilestoneCones } from "./timeline-zigzag-milestone-cones.jsx";

export const id = "timeline-zigzag-milestone-cones";

const LIMITS = Object.freeze({
  milestones: [4, 6],
  label: 22,
  description: 78,
  unit: 16,
});

export const systemInstruction = `Show a sequential timeline of ${LIMITS.milestones[0]}–${LIMITS.milestones[1]} milestones as inverted 3D conical pins standing on alternating low and high sockets along a zigzag baseline, with alternating captions above low cones and below high sockets. It suits product launch timelines, project roadmaps, rollout plans, and phased delivery schedules.
milestones holds ${LIMITS.milestones[0]}–${LIMITS.milestones[1]} ordered milestones from left to right. Each milestone has label (short 1–3 word heading, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), icon (a fitting Tabler icon such as tabler:bulb, tabler:device-mobile, tabler:shield-check, tabler:rocket, or tabler:chart-bar), and optional value (a positive number supplied only when the request gives a numeric measure for every milestone, which scales each cone's height proportionally). Supply value on every milestone or on none. Optional unit names the unit of value (up to ${LIMITS.unit} characters) only when value is supplied. Milestone numbers (01, 02, ...) derive automatically; do not prefix labels with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the timeline or roadmap")}`;

const milestoneSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    milestones: {
      type: "array",
      minItems: LIMITS.milestones[0],
      maxItems: LIMITS.milestones[1],
      items: milestoneSchema,
    },
  },
  required: ["milestones"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawMilestones = requireList(value.milestones, "milestones", {
    min: LIMITS.milestones[0],
    max: LIMITS.milestones[1],
    noun: "timeline milestones",
  });
  const milestones = rawMilestones.map((m, index) => {
    const field = `milestones[${index}]`;
    requireObject(m, field);
    requireKnownFields(m, field, milestoneSchema.properties);
    const out = {
      label: requiredText(m.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(m.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(m.icon, `${field}.icon`),
    };
    if (m.value !== undefined) {
      out.value = requiredNumber(m.value, `${field}.value`, { positive: true });
    }
    return out;
  });
  requireAllOrNone(milestones, "value", "milestones[].value must be supplied for every milestone or for none");
  const hasValues = milestones[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires value on every milestone");
  }
  requireDistinctText(milestones.map((m) => m.label), "milestones.label");
  return {
    ...presentationText(value),
    ...(unit !== undefined ? { unit } : {}),
    milestones,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutZigzagMilestoneCones(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(ZigzagMilestoneConesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
