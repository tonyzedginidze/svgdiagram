import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { FlywheelRingBody, layoutFlywheelRing } from "./cycle-flywheel-extruded-ring.jsx";

export const id = "cycle-flywheel-extruded-ring";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 18, description: 80, center: 20 });

export const systemInstruction =
  `Show a self-reinforcing loop of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as a thick projected flywheel ring cut into equal segments, each segment's chevron head pointing clockwise into the next, with each stage's name on its segment, the loop's subject on the hub in the middle, and each stage's note beside the ring. ` +
  "Suits growth and marketing flywheels, customer success loops, content and community engines, product-led growth loops and continuous improvement cycles, where the last stage feeds the first again. " +
  "Give the stages in loop order, starting from the stage the request names first or the natural entry point. " +
  `Each stage has a title of 1 to ${LIMITS.title} characters, one or two words, and a description of 1 to ${LIMITS.description} characters saying specifically what happens in that stage and how it feeds the next. ` +
  `Give center, 1 to ${LIMITS.center} characters, naming what the loop revolves around or builds (such as Customers, Community or Momentum). ` +
  "Use the facts the request gives and your own knowledge to make the descriptions specific. Equal segments show order and recurrence, never share, duration or effort; never invent numbers, percentages or dates. " +
  presentationInstruction("that names the loop");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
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
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] },
    },
  },
  required: ["center", "stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), center, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutFlywheelRing(parameters, measureText, options);
  return {
    body: React.createElement(FlywheelRingBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
