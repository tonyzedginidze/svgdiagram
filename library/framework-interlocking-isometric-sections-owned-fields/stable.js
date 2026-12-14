import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
  requireChoice,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./framework-interlocking-isometric-sections-owned-fields.jsx";
export const id = "framework-interlocking-isometric-sections-owned-fields";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Show four interlocking schematic cube sections with their content inside actual projected component fields. Supply exactly four groups with fixed internal ids upper-a,upper-b,lower-a,lower-b. The two upper sections span one horizontal direction and the two lower sections span the perpendicular direction. Each has name up to 16 characters and description up to 26 characters. Supply footnote up to 80 characters explaining that the assembly and section sizes are schematic, not measured volume or contribution. Preserve fixed section membership regardless of input order. Suitable for operating capabilities, partnership contributions and service ingredients. " +
  presentationInstruction("that names the assembled whole");
const roles = ["upper-a", "upper-b", "lower-a", "lower-b"],
  properties = {
    id: { type: "string", enum: roles },
    name: text(16),
    description: text(26),
  };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    footnote: text(80),
    groups: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["id", "name", "description"],
      },
    },
  },
  required: ["footnote", "groups"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", {
    min: 4,
    max: 4,
    noun: "interlocking sections",
  }).map((g, i) => {
    requireKnownFields(g, `groups[${i}]`, properties);
    return {
      id: requireChoice(g.id, `groups[${i}].id`, roles),
      name: requiredText(g.name, `groups[${i}].name`, { max: 16 }),
      description: requiredText(g.description, `groups[${i}].description`, {
        max: 26,
      }),
    };
  });
  if (new Set(groups.map((g) => g.id)).size !== 4)
    throw new TypeError("Every fixed cube section must appear once");
  requireDistinctText(
    groups.map((g) => g.name),
    "Section names",
  );
  return {
    ...presentationText(value),
    footnote: requiredText(value.footnote, "footnote", { max: 80 }),
    groups,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
