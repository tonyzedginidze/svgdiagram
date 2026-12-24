import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RocketBodyBandsBody, layoutRocketBodyBands } from "./layers-rocket-body-bands.jsx";

export const id = "layers-rocket-body-bands";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 24, description: 80 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages that build up to a launch as an upright rocket whose body is stacked into colored bands, one band per stage with its icon, read from the bottom band upward, each labelled beside the rocket with its number, title and description. Use for launch readiness checks, the components of a product launch, a go-to-market sequence, a fundraising build-up, or an onboarding ramp to go-live.
Give the stages in order, the first being the foundation drawn as the lowest band and the last the one closest to launch, drawn just under the nose. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the stage covers, and one icon id: a Tabler icon that fits (such as tabler:flask, tabler:shield-check, tabler:users, tabler:speakerphone, tabler:chart-line, tabler:rocket) or the thesvg-color logo of a named product, taking its -light variant when it has one. Bands are equal and carry no size; never invent numbers or dates.
${presentationInstruction("that names what is being launched")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "icon"] } },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(stage.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRocketBodyBands(parameters, measureText, options, localize);
  return { body: React.createElement(RocketBodyBandsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
