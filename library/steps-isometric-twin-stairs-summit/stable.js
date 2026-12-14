import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { TwinStairsBody, layoutTwinStairs } from "./steps-isometric-twin-stairs-summit.jsx";

export const id = "steps-isometric-twin-stairs-summit";

const LIMITS = Object.freeze({ steps: { min: 2, max: 5 }, name: 16, title: 22, description: 72, goal: 28 });

export const systemInstruction = `Show two parallel tracks that converge on one shared goal as two isometric staircases of solid numbered blocks climbing from the left and the right toward one summit block. Use for product and go-to-market work meeting at a launch, two teams merging into one organization, research and approval meeting at a market entry, or a buyer's and a seller's steps toward a closed deal.
left and right are the two tracks, each with a name of 1 to ${LIMITS.name} characters naming the track and ${LIMITS.steps.min} to ${LIMITS.steps.max} steps from the first (lowest) to the last (highest, just below the summit); the tracks may have different step counts. Each step has a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that step involves. goal is 1 to ${LIMITS.goal} characters naming the shared outcome both tracks reach. Each track's steps are equal shares of its climb: they show order within the track only, never duration, effort or timing across tracks; never invent numbers or dates.
${presentationInstruction("that names the shared goal and the two tracks")}`;

const stepProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const trackProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  steps: {
    type: "array", minItems: LIMITS.steps.min, maxItems: LIMITS.steps.max,
    items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["title", "description"] },
  },
};
const trackSchema = { type: "object", additionalProperties: false, properties: trackProperties, required: ["name", "steps"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    left: trackSchema,
    right: trackSchema,
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
  },
  required: ["left", "right", "goal"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validTrack(track, path) {
  requireObject(track, path);
  requireKnownFields(track, path, trackProperties);
  const steps = requireList(track.steps, `${path}.steps`, { ...LIMITS.steps, noun: "steps" }).map((step, index) => {
    const stepPath = `${path}.steps[${index}]`;
    requireObject(step, stepPath);
    requireKnownFields(step, stepPath, stepProperties);
    return {
      title: requiredText(step.title, `${stepPath}.title`, { max: LIMITS.title }),
      description: requiredText(step.description, `${stepPath}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(steps.map((step) => step.title), `${path} step titles`);
  return { name: requiredText(track.name, `${path}.name`, { max: LIMITS.name }), steps };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const left = validTrack(value.left, "left"), right = validTrack(value.right, "right");
  requireDistinctText([left.name, right.name], "track names");
  return { ...presentationText(value), left, right, goal: requiredText(value.goal, "goal", { max: LIMITS.goal }) };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTwinStairs(parameters, measureText, options);
  return { body: React.createElement(TwinStairsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
