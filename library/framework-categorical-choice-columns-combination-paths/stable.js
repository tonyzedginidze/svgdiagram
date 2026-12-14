import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { CombinationPathsBody, layoutCombinationPaths } from "./framework-categorical-choice-columns-combination-paths.jsx";

export const id = "framework-categorical-choice-columns-combination-paths";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const object = properties => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });
const dimensionProperties = { id: text(24), name: text(24) };
const choiceProperties = { id: text(24), group: text(24), title: text(28) };
const combinationProperties = {
  id: { ...text(3), pattern: "^[A-Z][A-Z0-9]{0,2}(?![\\s\\S])" },
  name: text(24),
  values: { type: "array", minItems: 2, maxItems: 4, items: text(24) },
};
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    dimensions: { type: "array", minItems: 2, maxItems: 4, items: object(dimensionProperties) },
    choices: { type: "array", minItems: 4, maxItems: 12, items: object(choiceProperties) },
    combinations: { type: "array", minItems: 1, maxItems: 2, items: object(combinationProperties) },
  },
  required: ["dimensions", "choices", "combinations"],
};
export const systemInstruction = `Show morphological combinations across categorical alternatives, with no numeric scale or preference ranking. Suits event formats, meal concepts and training offers. Give 2–4 dimensions in source order, each with exact internal id of 1–24 characters and name of 1–24. Give 4–12 choices, exactly 2–3 for every dimension, each with exact id of 1–24, group naming its exact dimension id and title of 1–28. Preserve choice order within its dimension. Give 1–2 explicitly selected combinations: id is a visible reference of 1–3 capital letters or digits starting with a letter; name is 1–24 characters; values is one exact choice id for each dimension in dimension order. Select only supplied combinations, never infer compatibility, feasibility, a winner or values for missing choices. Alternatives not selected remain considered alternatives, not rejected ones. Use specific wording and never invent amounts, percentages or dates. Mark illustrative concepts in subtext. ${presentationInstruction("that names the combination space")}`;
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "finish", "typography", "spacing"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  accents: { type: "colors", count: 2, label: "Combination identities", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.dimensions, "dimensions", { min: 2, max: 4, noun: "categorical dimensions" });
  requireList(value.choices, "choices", { min: 4, max: 12, noun: "categorical alternatives" });
  requireList(value.combinations, "combinations", { min: 1, max: 2, noun: "supplied combinations" });
  const dimensions = value.dimensions.map((dimension, index) => {
    const field = `dimensions[${index}]`;
    requireKnownFields(dimension, field, dimensionProperties);
    return { id: requiredExactText(dimension.id, `${field}.id`, { max: 24 }), name: requiredText(dimension.name, `${field}.name`, { max: 24 }) };
  });
  const choices = value.choices.map((choice, index) => {
    const field = `choices[${index}]`;
    requireKnownFields(choice, field, choiceProperties);
    return { id: requiredExactText(choice.id, `${field}.id`, { max: 24 }), group: requiredExactText(choice.group, `${field}.group`, { max: 24 }), title: requiredText(choice.title, `${field}.title`, { max: 28 }) };
  });
  const dimensionIds = new Set(dimensions.map(dimension => dimension.id));
  const byChoice = new Map(choices.map(choice => [choice.id, choice]));
  if (dimensionIds.size !== dimensions.length || byChoice.size !== choices.length) throw new TypeError("Dimension and choice ids must each be distinct exact identifiers");
  requireDistinctText(dimensions.map(dimension => dimension.name), "dimension names");
  for (const choice of choices) if (!dimensionIds.has(choice.group)) throw new TypeError(`Choice ${choice.id} refers to unknown dimension ${choice.group}`);
  for (const dimension of dimensions) {
    const alternatives = choices.filter(choice => choice.group === dimension.id);
    if (alternatives.length < 2 || alternatives.length > 3) throw new TypeError(`Dimension ${dimension.id} must own 2–3 categorical alternatives`);
    requireDistinctText(alternatives.map(choice => choice.title), `Choices in ${dimension.id}`);
  }
  const combinations = value.combinations.map((combination, index) => {
    const field = `combinations[${index}]`;
    requireKnownFields(combination, field, combinationProperties);
    const id = requiredExactText(combination.id, `${field}.id`, { max: 3 });
    if (!/^[A-Z][A-Z0-9]{0,2}(?![\s\S])/.test(id)) throw new TypeError(`${field}.id must be 1–3 capital letters or digits starting with a letter`);
    requireList(combination.values, `${field}.values`, { min: dimensions.length, max: dimensions.length, noun: "exact choice references" });
    const values = combination.values.map((reference, dimensionIndex) => {
      const choiceId = requiredExactText(reference, `${field}.values[${dimensionIndex}]`, { max: 24 });
      if (byChoice.get(choiceId)?.group !== dimensions[dimensionIndex].id) throw new TypeError(`${field}.values[${dimensionIndex}] must name an exact choice in dimension ${dimensions[dimensionIndex].id}`);
      return choiceId;
    });
    return { id, name: requiredText(combination.name, `${field}.name`, { max: 24 }), values };
  });
  if (new Set(combinations.map(combination => combination.id)).size !== combinations.length) throw new TypeError("Combination display keys must be distinct");
  requireDistinctText(combinations.map(combination => combination.name), "combination names");
  if (new Set(combinations.map(combination => JSON.stringify(combination.values))).size !== combinations.length) throw new TypeError("Named combinations must select different supplied alternatives");
  return { ...presentationText(value), dimensions, choices, combinations };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutCombinationPaths(parameters, measureText, options);
  return { body: React.createElement(CombinationPathsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
