import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { FACES, PIECES_PER_FACE, PuzzleCubeBody, layoutPuzzleCube } from "./framework-jigsaw-puzzle-cube.jsx";

export const id = "framework-jigsaw-puzzle-cube";

const LIMITS = Object.freeze({ groups: FACES.length, components: FACES.length * PIECES_PER_FACE, name: 24, title: 26, description: 64 });

export const systemInstruction = `Show one whole made of ${LIMITS.groups} groups of ${PIECES_PER_FACE} components as an isometric puzzle cube: each group is one visible face of the cube, cut into ${PIECES_PER_FACE} interlocking jigsaw pieces, and each piece is one component, with a leader to its title and description beside the cube. Use for the dimensions of an operating model (people, process, technology), the layers of a product offering, the pillars of a strategy, or the subject areas of a program.
Give exactly ${LIMITS.groups} groups, each with a distinct name of 1 to ${LIMITS.name} characters: the first names the top face, the second the left face, the third the right face. Give exactly ${LIMITS.components} components, ${PIECES_PER_FACE} per group, each naming its group exactly as written, with a distinct title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that component contributes. Within a group, list components in the order the request gives them. Merge or split components only as the request allows and never invent one to fill a face. Piece positions and the tabs between neighbouring pieces imply no rank, sequence or dependency; never invent numbers.
${presentationInstruction("that names the whole the groups make up")}`;

const groupProperties = { name: { type: "string", minLength: 1, maxLength: LIMITS.name } };
const componentProperties = {
  group: { type: "string", minLength: 1, maxLength: LIMITS.name },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array", minItems: LIMITS.groups, maxItems: LIMITS.groups,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["name"] },
    },
    components: {
      type: "array", minItems: LIMITS.components, maxItems: LIMITS.components,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["group", "title", "description"] },
    },
  },
  required: ["groups", "components"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { min: LIMITS.groups, max: LIMITS.groups, noun: "groups" }).map((group, index) => {
    requireKnownFields(group, `groups[${index}]`, groupProperties);
    return { name: requiredExactText(group.name, `groups[${index}].name`, { max: LIMITS.name }) };
  });
  const names = groups.map((group) => group.name);
  requireDistinctText(names, "group names");
  const components = requireList(value.components, "components", { min: LIMITS.components, max: LIMITS.components, noun: "components" }).map((component, index) => {
    const path = `components[${index}]`;
    requireKnownFields(component, path, componentProperties);
    const group = requiredExactText(component.group, `${path}.group`, { max: LIMITS.name });
    if (!names.includes(group)) throw new TypeError(`${path}.group must be one of the group names: ${names.join(", ")}`);
    return {
      group,
      title: requiredText(component.title, `${path}.title`, { max: LIMITS.title }),
      description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
    };
  });
  for (const name of names) {
    const count = components.filter((component) => component.group === name).length;
    if (count !== PIECES_PER_FACE) throw new TypeError(`Group "${name}" must hold exactly ${PIECES_PER_FACE} components, one per piece of its face, not ${count}`);
  }
  requireDistinctText(components.map((component) => component.title), "component titles");
  return { ...presentationText(value), groups, components };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutPuzzleCube(parameters, measureText, options);
  return { body: React.createElement(PuzzleCubeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
