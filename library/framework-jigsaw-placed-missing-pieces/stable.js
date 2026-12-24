import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { JIGSAW_COUNTS, JigsawBody, layoutJigsaw } from "./framework-jigsaw-placed-missing-pieces.jsx";

export const id = "framework-jigsaw-placed-missing-pieces";

const LIMITS = Object.freeze({ components: [6, 12], label: 22, heading: 20 });
const COUNTS = JIGSAW_COUNTS.join(", ");

export const systemInstruction = `Show the parts of one whole as the interlocking pieces of a jigsaw: a part that is in place sits seated in the puzzle, and a part that is missing hovers over its open slot, so the gaps are seen at once. It suits launch readiness, the capabilities of a platform, roles hired for a team, documents collected for an application, or an unordered checklist. Give placedLabel and missingLabel, each 1–${LIMITS.heading} characters, naming the two states in the request's terms, such as In place and Missing or Hired and Open. Give components in the request's order: exactly ${COUNTS.replace(/, (\d+)$/, " or $1")} of them, so the puzzle is a full rectangle; merge or split parts only as the request allows, and never invent a part to reach a count. Each component has a distinct label of 1–${LIMITS.label} characters and placed, true when the request says the part is done, present or available and false when it is missing, open or not yet done. Never guess a state the request does not give. Neighboring pieces imply no relationship. ${presentationInstruction("that names the whole and what is still missing")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    placedLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    components: {
      type: "array",
      minItems: LIMITS.components[0],
      maxItems: LIMITS.components[1],
      items: {
        type: "object",
        properties: { label: { type: "string", minLength: 1, maxLength: LIMITS.label }, placed: { type: "boolean" } },
        required: ["label", "placed"],
      },
    },
  },
  required: ["placedLabel", "missingLabel", "components"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.components, "components", { min: LIMITS.components[0], max: LIMITS.components[1], noun: "components" });
  if (!JIGSAW_COUNTS.includes(value.components.length)) throw new TypeError(`components must hold ${COUNTS} parts so the puzzle is a full rectangle, not ${value.components.length}`);
  const components = value.components.map((component, index) => {
    const field = `components[${index}]`;
    requireObject(component, field);
    if (typeof component.placed !== "boolean") throw new TypeError(`${field}.placed must be true or false`);
    return { label: requiredText(component.label, `${field}.label`, { max: LIMITS.label }), placed: component.placed };
  });
  requireDistinctText(components.map((component) => component.label), "Component labels");
  const placedLabel = requiredText(value.placedLabel, "placedLabel", { max: LIMITS.heading });
  const missingLabel = requiredText(value.missingLabel, "missingLabel", { max: LIMITS.heading });
  requireDistinctText([placedLabel, missingLabel], "placedLabel and missingLabel");
  return { ...presentationText(value), placedLabel, missingLabel, components };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJigsaw(parameters, measureText, localize);
  return {
    body: React.createElement(JigsawBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
