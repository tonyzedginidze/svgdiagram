import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  FEELING_IDS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { JourneyChevronWaveBody, layoutJourneyChevronWave } from "./journey-chevron-lanes-emotion-wave.jsx";

export const id = "journey-chevron-lanes-emotion-wave";

const LIMITS = Object.freeze({
  stages: [3, 5],
  touchpointsPerStage: [1, 3],
  pointsPerStage: [1, 3],
  stageTitle: 18,
  stageDescription: 56,
  touchpointLabel: 16,
  point: 52,
});

export const systemInstruction = `Show a multi-stage experience as a columnar journey map with numbered interlocking stage chevrons above three horizontal lanes: an ordinal emotional journey wave, icon-grid key touchpoints, and bulleted opportunities. It suits customer journeys, B2B buyer paths, employee onboarding, patient care pathways, and service experience reviews. stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered stages from left to right. Each stage has title (up to ${LIMITS.stageTitle} characters), description (short stage summary up to ${LIMITS.stageDescription} characters), icon (a Tabler icon such as tabler:speakerphone, tabler:search, tabler:shopping-cart, tabler:user-check, or tabler:heart), optional feeling (one of ${FEELING_IDS.join(", ")}; omit when the stage's emotion was not observed, never invent or default to neutral), and points (${LIMITS.pointsPerStage[0]}–${LIMITS.pointsPerStage[1]} concise opportunity statements, up to ${LIMITS.point} characters each). touchpoints is a flat list of key channels attached to stages: each entry has stage (matching an exact stage title), label (up to ${LIMITS.touchpointLabel} characters), and icon (a Tabler icon such as tabler:browser, tabler:mail, or tabler:headset), with ${LIMITS.touchpointsPerStage[0]}–${LIMITS.touchpointsPerStage[1]} touchpoints per stage. Stage numbers (1, 2, ...) derive automatically; do not prefix titles with numbers. ${presentationInstruction("that names the journey and audience")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const stageSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.stageTitle),
    description: textSchema(LIMITS.stageDescription),
    icon: textSchema(48),
    feeling: { type: "string", enum: FEELING_IDS },
    points: { type: "array", items: textSchema(LIMITS.point), minItems: LIMITS.pointsPerStage[0], maxItems: LIMITS.pointsPerStage[1] },
  },
  required: ["title", "description", "icon", "points"],
  additionalProperties: false,
};

const touchpointSchema = {
  type: "object",
  properties: {
    stage: textSchema(LIMITS.stageTitle),
    label: textSchema(LIMITS.touchpointLabel),
    icon: textSchema(48),
  },
  required: ["stage", "label", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
    touchpoints: {
      type: "array",
      items: touchpointSchema,
      minItems: LIMITS.stages[0] * LIMITS.touchpointsPerStage[0],
      maxItems: LIMITS.stages[1] * LIMITS.touchpointsPerStage[1],
    },
  },
  required: ["stages", "touchpoints"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    const title = requiredExactText(stage.title, `${field}.title`, { max: LIMITS.stageTitle });
    const description = requiredText(stage.description, `${field}.description`, { max: LIMITS.stageDescription });
    const icon = requiredIcon(stage.icon, `${field}.icon`);
    const feeling = stage.feeling === undefined ? undefined : requireChoice(optionalText(stage.feeling, `${field}.feeling`, { max: 20 }), `${field}.feeling`, FEELING_IDS);
    requireList(stage.points, `${field}.points`, { min: LIMITS.pointsPerStage[0], max: LIMITS.pointsPerStage[1], noun: "opportunities" });
    const points = stage.points.map((point, pIdx) => requiredText(point, `${field}.points[${pIdx}]`, { max: LIMITS.point }));
    return {
      title,
      description,
      icon,
      ...(feeling !== undefined && { feeling }),
      points,
    };
  });
  const stageTitles = stages.map((stage) => stage.title);
  requireDistinctText(stageTitles, "stages.title");

  requireList(v.touchpoints, "touchpoints", {
    min: stages.length * LIMITS.touchpointsPerStage[0],
    max: stages.length * LIMITS.touchpointsPerStage[1],
    noun: "touchpoints",
  });
  const countsByStage = new Map(stageTitles.map((title) => [title, 0]));
  const touchpoints = v.touchpoints.map((tp, index) => {
    const field = `touchpoints[${index}]`;
    requireObject(tp, field);
    requireKnownFields(tp, field, touchpointSchema.properties);
    const stage = requiredExactText(tp.stage, `${field}.stage`, { max: LIMITS.stageTitle });
    if (!countsByStage.has(stage)) {
      throw new TypeError(`${field}.stage must match one of the stages exactly; got ${JSON.stringify(stage)}`);
    }
    countsByStage.set(stage, countsByStage.get(stage) + 1);
    return {
      stage,
      label: requiredText(tp.label, `${field}.label`, { max: LIMITS.touchpointLabel }),
      icon: requiredIcon(tp.icon, `${field}.icon`),
    };
  });
  for (const [stage, count] of countsByStage) {
    if (count < LIMITS.touchpointsPerStage[0] || count > LIMITS.touchpointsPerStage[1]) {
      throw new TypeError(`stage ${JSON.stringify(stage)} must have ${LIMITS.touchpointsPerStage[0]}–${LIMITS.touchpointsPerStage[1]} touchpoints; received ${count}`);
    }
  }

  return {
    ...presentationText(v),
    stages,
    touchpoints,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutJourneyChevronWave(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(JourneyChevronWaveBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
