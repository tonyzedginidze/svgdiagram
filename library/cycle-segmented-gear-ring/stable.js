import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SegmentedGearBody, layoutSegmentedGear } from "./cycle-segmented-gear-ring.jsx";

export const id = "cycle-segmented-gear-ring";

const LIMITS = Object.freeze({ stages: { min: 6, max: 12 }, title: 22, date: 14, center: 24 });

export const systemInstruction =
  `Show one turning cycle of ${LIMITS.stages.min} to ${LIMITS.stages.max} recurring stages as a single segmented spur gear: each stage is an equal segment of the gear's ring carrying its icon and the same whole number of teeth, numbered clockwise from the top, with its title outside its teeth and the cycle's name on the raised hub. ` +
  "Suits annual operating calendars (one stage per month or period), planning and budgeting cycles, recurring release or maintenance rhythms, and the parts of an operating system that must mesh to keep it turning. " +
  "Give the stages in cycle order, starting from the stage the request names first or the natural start of the cycle. " +
  `Each stage has a title of 1 to ${LIMITS.title} characters, two or three words, naming what happens in that stage, and an icon. ` +
  `Optionally give each stage a date of 1 to ${LIMITS.date} characters, such as a month, quarter or week, only when the request supplies or clearly implies when each stage happens; give it for every stage or for none. ` +
  `Give center, 1 to ${LIMITS.center} characters, naming the cycle as a whole (such as Retail year or Planning cycle). ` +
  "Equal segments show order and recurrence, never share, duration or effort; never invent numbers, percentages or dates. " +
  "Icons: a fitting Tabler icon such as tabler:target, tabler:calendar, tabler:users or tabler:chart-bar, or a thesvg-color logo (its -light variant when it has one) for a named product, company or technology. " +
  presentationInstruction("that names the cycle");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  date: { type: "string", minLength: 1, maxLength: LIMITS.date, description: "When the stage happens, as written, such as March or Q2. Supply for every stage or for none." },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "icon"] },
    },
  },
  required: ["center", "stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const date = optionalTimeLabel(stage.date, `${path}.date`, { max: LIMITS.date });
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    ...(date !== undefined && { date }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  requireAllOrNone(stages, "date", "stages[].date must be supplied for every stage or for none");
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), center, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSegmentedGear(parameters, measureText, options);
  return {
    body: React.createElement(SegmentedGearBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
