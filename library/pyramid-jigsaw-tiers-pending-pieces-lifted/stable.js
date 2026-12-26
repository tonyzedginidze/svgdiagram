import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { JigsawPyramidBody, layoutJigsawPyramid } from "./pyramid-jigsaw-tiers-pending-pieces-lifted.jsx";

export const id = "pyramid-jigsaw-tiers-pending-pieces-lifted";

const LIMITS = Object.freeze({ components: { min: 6, max: 10 }, rows: { min: 3, max: 4 }, missing: 3, title: 24, description: 64, heading: 20 });

export const systemInstruction = `Show ${LIMITS.components.min} to ${LIMITS.components.max} building blocks of one goal as the solid interlocking jigsaw pieces of a front-facing pyramid of ${LIMITS.rows.min} or ${LIMITS.rows.max} tiers: a block that is in place sits locked into the pyramid, and a pending one floats lifted out in front of its empty, dashed socket, so what is still missing is seen at once. Each piece carries its number and leads to its name and description, under a key of the two states. Use for launch readiness, strategy building blocks, capability build-out, a programme's workstreams or the parts of an operating model.
Give placedLabel and missingLabel, each 1 to ${LIMITS.heading} characters, naming the two states in the request's terms, such as In place and Pending or Done and Planned. Give components from the apex down, tier by tier, left to right within a tier. Each has row, the zero-based tier index: row 0 is the apex and holds exactly one component, the culminating one; each next row is one tier lower, rows run without gaps to row ${LIMITS.rows.min - 1} or ${LIMITS.rows.max - 1} at the base, and row n holds 1 to n + 1 components, so the foundations sit at the base. Each component has a distinct title of 1 to ${LIMITS.title} characters naming the building block, a description of 1 to ${LIMITS.description} characters saying specifically what it covers, and placed: true when the request says it exists, is done or ready, and false when it is pending, planned or not yet done. At least one component is in place and at most ${LIMITS.missing} are pending. Never guess a state the request does not give; piece sizes and neighbours carry no amount or relationship. Never invent numbers.
${presentationInstruction("that names the goal and what it still lacks")}`;

const componentProperties = {
  row: { type: "integer", minimum: 0, maximum: LIMITS.rows.max - 1 },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  placed: { type: "boolean" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    placedLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    components: {
      type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["row", "title", "description", "placed"] },
    },
  },
  required: ["placedLabel", "missingLabel", "components"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireKnownFields(component, path, componentProperties);
  if (!Number.isInteger(component.row) || component.row < 0 || component.row >= LIMITS.rows.max) throw new TypeError(`${path}.row must be a whole number from 0 to ${LIMITS.rows.max - 1}`);
  if (typeof component.placed !== "boolean") throw new TypeError(`${path}.placed must be true or false`);
  return {
    row: component.row,
    title: requiredText(component.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
    placed: component.placed,
  };
}

function requireTiers(components) {
  if (components[0].row !== 0) throw new TypeError("components[0].row must be 0 for the apex of the pyramid");
  components.forEach((component, index) => {
    const previous = index ? components[index - 1].row : 0;
    if (component.row !== previous && component.row !== previous + 1) {
      throw new TypeError(`components must run from the apex down, tier by tier: components[${index}].row is ${component.row} after row ${previous}`);
    }
  });
  const rows = components.at(-1).row + 1;
  if (rows < LIMITS.rows.min) throw new TypeError(`The pyramid needs ${LIMITS.rows.min} or ${LIMITS.rows.max} tiers; components reach only row ${rows - 1}`);
  Array.from({ length: rows }, (_, row) => components.filter((component) => component.row === row).length).forEach((count, row) => {
    if (count > row + 1) throw new TypeError(`Row ${row} holds ${count} components; row ${row} holds at most ${row + 1}, so every piece keeps room for its tabs`);
  });
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map(validComponent);
  requireTiers(components);
  requireDistinctText(components.map((component) => component.title), "component titles");
  const missing = components.filter((component) => !component.placed).length;
  if (missing === components.length) throw new TypeError("At least one component must be in place, so the pyramid has a piece to stand");
  if (missing > LIMITS.missing) throw new TypeError(`At most ${LIMITS.missing} components may be pending, so each lifted piece leaves its socket in view; ${missing} are`);
  const placedLabel = requiredText(value.placedLabel, "placedLabel", { max: LIMITS.heading });
  const missingLabel = requiredText(value.missingLabel, "missingLabel", { max: LIMITS.heading });
  requireDistinctText([placedLabel, missingLabel], "placedLabel and missingLabel");
  return { ...presentationText(value), placedLabel, missingLabel, components };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJigsawPyramid(parameters, measureText, options, localize);
  return { body: React.createElement(JigsawPyramidBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
