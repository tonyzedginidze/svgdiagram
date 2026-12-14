import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { InterlinkedSquaresBody, layoutInterlinkedSquares } from "./cycle-interlinked-rounded-squares.jsx";

export const id = "cycle-interlinked-rounded-squares";

const LIMITS = Object.freeze({
  stages: { min: 6, max: 8 },
  hubLabel: 24,
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a continuous cycle of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as a closed ring of interlinked rounded-square chain frames rotating around a central core hub, with balanced left and right callout columns matched to the ring positions. Use for recurring multi-stage loops anchored around one shared theme, such as a customer lifecycle, a product engineering loop, an annual operating rhythm or an incident readiness cycle.
Give hub with an icon and a short 1 to ${LIMITS.hubLabel} character label drawn inside the open central ring.
Give ${LIMITS.stages.min} to ${LIMITS.stages.max} stages in clockwise cycle order starting at 12 o'clock. Each stage has an icon drawn upright inside its square frame above its two-digit step number, a distinct title of 1 to ${LIMITS.title} characters, and a description of 1 to ${LIMITS.description} characters stating specifically what happens or is produced in that stage. Equal chain links show sequence and interdependence only, never duration or effort; never invent dates or numbers.
${NODE_ICON_INSTRUCTION}
${presentationInstruction("that names the cycle")}`;

const hubProperties = {
  icon: { type: "string", minLength: 1 },
  label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
};

const stageProperties = {
  icon: { type: "string", minLength: 1 },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      additionalProperties: false,
      properties: hubProperties,
      required: ["icon", "label"],
    },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["icon", "title", "description"],
      },
    },
  },
  required: ["hub", "stages"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validHub(hub) {
  requireKnownFields(hub, "hub", hubProperties);
  return {
    icon: requiredIcon(hub.icon, "hub.icon"),
    label: requiredText(hub.label, "hub.label", { max: LIMITS.hubLabel }),
  };
}

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  return {
    icon: requiredIcon(stage.icon, `${path}.icon`),
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const hub = validHub(value.hub);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  return { ...presentationText(value), hub, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInterlinkedSquares(parameters, measureText, options);
  return { body: React.createElement(InterlinkedSquaresBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
