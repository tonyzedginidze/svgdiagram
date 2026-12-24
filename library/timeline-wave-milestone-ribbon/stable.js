import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalTimeLabel,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { WaveTimelineBody, layoutWaveTimeline } from "./timeline-wave-milestone-ribbon.jsx";

export const id = "timeline-wave-milestone-ribbon";

const LIMITS = Object.freeze({
  minMilestones: 3,
  maxMilestones: 7,
  date: 16,
  title: 24,
  description: 84,
});

const milestoneProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction =
  "Show three to seven chronologically ordered milestones anchored to the alternating crests and troughs of a 3D-extruded " +
  "sinusoidal ribbon timeline, with circular icon medallions and centered dated callouts alternating above and below the wave. " +
  `Give ${LIMITS.minMilestones}–${LIMITS.maxMilestones} milestones in chronological order, each with a distinct title ` +
  `(1–${LIMITS.title} characters), a concise description (1–${LIMITS.description} characters), a supported icon, and an optional ` +
  `readable date or period label (1–${LIMITS.date} characters, such as 2024, Q2 2025, or Oct 2026; supply date on every milestone ` +
  "or on none, and never invent dates). Horizontal wave spacing is schematic and represents milestone sequence, not proportional elapsed time. " +
  "Icons: use a fitting Tabler icon such as tabler:rocket, tabler:users-group, tabler:package, tabler:trending-up, tabler:world or tabler:flag, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the timeline or roadmap");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    milestones: {
      type: "array",
      minItems: LIMITS.minMilestones,
      maxItems: LIMITS.maxMilestones,
      items: {
        type: "object",
        additionalProperties: false,
        properties: milestoneProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["milestones"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validMilestone(milestone, index) {
  const field = `milestones[${index}]`;
  requireKnownFields(milestone, field, milestoneProperties);
  const date = optionalTimeLabel(milestone.date, `${field}.date`, { max: LIMITS.date });
  return {
    ...(date !== undefined && { date }),
    title: requiredText(milestone.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(milestone.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(milestone.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", {
    min: LIMITS.minMilestones,
    max: LIMITS.maxMilestones,
    noun: "milestones",
  }).map(validMilestone);
  requireAllOrNone(milestones, "date", "Give every milestone a date, or leave date off all of them");
  requireDistinctText(milestones.map((milestone) => milestone.title), "Milestone titles");
  return { ...presentationText(value), milestones };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWaveTimeline(parameters, measureText, localize);
  return {
    body: React.createElement(WaveTimelineBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
