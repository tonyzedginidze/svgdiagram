import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { CantileverBridgeBody, layoutCantileverBridge } from "./progress-cantilever-bridge-meeting-gap.jsx";

export const id = "progress-cantilever-bridge-meeting-gap";

const LIMITS = Object.freeze({ perSide: [2, 5], label: 18, side: 24 });
const SIDES = Object.freeze(["left", "right"]);
const KINDS = Object.freeze(["done", "planned"]);

export const systemInstruction = `Show a bridge built from both banks: a deck cantilevered out from each side of a gorge, each team's milestones running from its bank toward the middle, finished ones as cast deck segments and planned ones as dashed outlines, so the gap between the two built ends is the work left before the sides meet. Use for two teams or organizations working toward each other: frontend and backend meeting at an integration, two merging companies converging on one system, a vendor and a client building to a handover.
Give leftLabel and rightLabel, the two sides (1 to ${LIMITS.side} characters each). Give milestones, ${LIMITS.perSide[0]} to ${LIMITS.perSide[1]} per side, each with label (1 to ${LIMITS.label} characters), side ("left" or "right") and kind ("done" or "planned"), listed per side in order from its bank toward the middle; on each side every done milestone comes before every planned one. Use only supplied milestones and statuses.
${presentationInstruction("that names what the two sides are building toward")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    leftLabel: { type: "string", minLength: 1, maxLength: LIMITS.side, description: "The side building from the left bank." },
    rightLabel: { type: "string", minLength: 1, maxLength: LIMITS.side, description: "The side building from the right bank." },
    milestones: {
      type: "array",
      minItems: LIMITS.perSide[0] * 2,
      maxItems: LIMITS.perSide[1] * 2,
      description: "Milestones per side in order from its bank toward the middle, done before planned.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Milestone name." },
          side: { type: "string", enum: SIDES, description: "The side the milestone belongs to." },
          kind: { type: "string", enum: KINDS, description: "done or planned." },
        },
        required: ["label", "side", "kind"],
      },
    },
  },
  required: ["leftLabel", "rightLabel", "milestones"],
};

export const options = {
  accent: { type: "color", label: "Left deck", optional: true },
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const milestones = requireList(value.milestones, "milestones", { min: LIMITS.perSide[0] * 2, max: LIMITS.perSide[1] * 2, noun: "milestones" }).map((milestone, index) => {
    const field = `milestones[${index}]`;
    requireKnownFields(requireObject(milestone, field), field, responseSchema.properties.milestones.items.properties);
    return {
      label: requiredText(milestone.label, `${field}.label`, { max: LIMITS.label }),
      side: requireChoice(milestone.side, `${field}.side`, SIDES),
      kind: requireChoice(milestone.kind, `${field}.kind`, KINDS),
    };
  });
  requireDistinctText(milestones.map((milestone) => milestone.label), "milestones labels");
  SIDES.forEach((side) => {
    const own = milestones.filter((milestone) => milestone.side === side);
    if (own.length < LIMITS.perSide[0] || own.length > LIMITS.perSide[1]) throw new TypeError(`The ${side} side has ${own.length} milestones; give ${LIMITS.perSide[0]} to ${LIMITS.perSide[1]}`);
    const firstPlanned = own.findIndex((milestone) => milestone.kind === "planned");
    if (firstPlanned >= 0 && own.slice(firstPlanned).some((milestone) => milestone.kind === "done")) {
      throw new TypeError(`The ${side} side lists a done milestone after a planned one; a deck is cast from the bank outward, so list done milestones first`);
    }
  });
  return {
    ...presentationText(value), milestones,
    leftLabel: requiredText(value.leftLabel, "leftLabel", { max: LIMITS.side }),
    rightLabel: requiredText(value.rightLabel, "rightLabel", { max: LIMITS.side }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCantileverBridge(parameters, measureText, options, localize);
  return { body: React.createElement(CantileverBridgeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
