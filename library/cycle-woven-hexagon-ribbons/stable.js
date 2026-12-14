import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { WovenHexagonBody, layoutWovenHexagon } from "./cycle-woven-hexagon-ribbons.jsx";

export const id = "cycle-woven-hexagon-ribbons";

const LIMITS = Object.freeze({ stages: { min: 6, max: 6 }, center: 26, title: 24, description: 84 });

export const systemInstruction = `Show a continuous six-stage cycle as a woven three-band hexagon around a central core label: each of the six hexagonal sides is drawn as three parallel tonal ribbon strips that curve around the outer corner and tuck behind the next side in clockwise order, with three aligned numbered callout blocks flanking the left and three flanking the right. Use for recurring six-stage loops around one shared theme, such as a product delivery cycle, a strategic planning rhythm, a customer lifecycle, a quality improvement loop or an annual operating cadence.
Give center as a short 1 to ${LIMITS.center} character core label drawn inside the open central hexagon, and give exactly ${LIMITS.stages.min} stages in clockwise cycle order starting at the top-right side. Each stage has a title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters stating specifically what happens or is produced in that stage. Equal sides show sequence and recurrence only, never duration or effort; never invent dates or numbers.
${presentationInstruction("that names the cycle")}`;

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
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), center, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutWovenHexagon(parameters, measureText, options);
  return { body: React.createElement(WovenHexagonBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
