import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { HouseOfCardsBody, layoutHouseOfCards } from "./layers-house-of-cards-dependency-risk.jsx";

export const id = "layers-house-of-cards-dependency-risk";

const LIMITS = Object.freeze({ components: { min: 3, max: 10 }, base: { min: 2, max: 4 }, name: 28, description: 64, keyLabel: 24 });

export const systemInstruction = `Show a house of cards: each component is one leaning pair of cards, the base components stand on the floor, and every other component stands on a flat card bridging exactly two neighbouring components on the level below, the two it rests on. One supplied fragile component is highlighted and every component resting on it, directly or through others, is marked at risk. Use for dependencies that stack on one another: services built on shared infrastructure, a plan resting on assumptions, revenue resting on a few customers, a team resting on key people, leverage stacked on borrowed money.
Give ${LIMITS.components.min} to ${LIMITS.components.max} components, each with a name of 1 to ${LIMITS.name} characters, a description of 1 to ${LIMITS.description} characters saying specifically what it is or does, and, for every component above the base, restsOn naming exactly the two components it stands on, which must be neighbours on one level. Leave restsOn out for the ${LIMITS.base.min} to ${LIMITS.base.max} base components, listed left to right in the order given; each pair of neighbours carries at most one component, so each level holds fewer components than the one below, up to four levels. Name the fragile component exactly in fragile, and give fragileLabel and atRiskLabel, the key captions for the fragile component and the components at risk (1 to ${LIMITS.keyLabel} characters each, such as Single point of failure and Falls with it). Never invent numbers or dates.
${presentationInstruction("that names the system at risk")}`;

const componentProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  restsOn: { type: "array", minItems: 2, maxItems: 2, items: { type: "string", minLength: 1, maxLength: LIMITS.name }, description: "Exact names of the two neighbouring components on the level below that this component stands on; omitted for base components." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    components: {
      type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["name", "description"] },
    },
    fragile: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the one fragile component." },
    fragileLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
    atRiskLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel },
  },
  required: ["components", "fragile", "fragileLabel", "atRiskLabel"],
};

export const options = {
  accent: { type: "color", label: "Stable card color", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireObject(component, path);
  requireKnownFields(component, path, componentProperties);
  const valid = {
    name: requiredExactText(component.name, `${path}.name`, { max: LIMITS.name }),
    description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
  };
  if (component.restsOn === undefined) return valid;
  const restsOn = requireList(component.restsOn, `${path}.restsOn`, { min: 2, max: 2, noun: "components" })
    .map((name, at) => requiredExactText(name, `${path}.restsOn[${at}]`, { max: LIMITS.name }));
  if (restsOn[0] === restsOn[1]) throw new TypeError(`${path}.restsOn must name two different components`);
  return { ...valid, restsOn };
}

// The levels from the floor up, each its component names left to right and, above the base, the gap below each one
// stands over (the index of its left support): the base in supplied order, each component
// above over the gap between the two neighbours it rests on. Throws when a support is unknown, on another level, not a
// neighbour, already carrying another component, or part of a cycle.
export function stackLevels(components) {
  const byName = new Map(components.map((component) => [component.name, component]));
  const base = components.filter((component) => !component.restsOn);
  if (base.length < LIMITS.base.min || base.length > LIMITS.base.max) {
    throw new TypeError(`components must include ${LIMITS.base.min} to ${LIMITS.base.max} base components without restsOn; received ${base.length}`);
  }
  components.forEach((component, index) => component.restsOn?.forEach((name, at) => {
    if (!byName.has(name)) throw new TypeError(`components[${index}].restsOn[${at}] names no component: ${JSON.stringify(name)}`);
    if (name === component.name) throw new TypeError(`components[${index}].restsOn cannot name the component itself`);
  }));
  const levels = [{ names: base.map((component) => component.name), gaps: null }];
  const placed = new Set(levels[0].names);
  while (placed.size < components.length) {
    const below = levels.at(-1).names;
    const gaps = new Map();
    components.forEach((component, index) => {
      if (placed.has(component.name) || !component.restsOn.every((name) => below.includes(name))) return;
      const [left, right] = component.restsOn.map((name) => below.indexOf(name)).sort((a, b) => a - b);
      if (right - left !== 1) throw new TypeError(`components[${index}].restsOn must name two neighbouring components on the level below`);
      if (gaps.has(left)) throw new TypeError(`components[${index}] and ${JSON.stringify(gaps.get(left))} cannot both rest on the same pair of components`);
      gaps.set(left, component.name);
    });
    if (!gaps.size) {
      const stranded = components.findIndex((component) => !placed.has(component.name));
      throw new TypeError(`components[${stranded}].restsOn must name two neighbouring components on one level, with no cycle`);
    }
    const level = [...gaps.entries()].sort(([a], [b]) => a - b);
    levels.push({ names: level.map(([, name]) => name), gaps: level.map(([gap]) => gap) });
    level.forEach(([, name]) => placed.add(name));
  }
  return levels;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map(validComponent);
  requireDistinctText(components.map((component) => component.name), "component names");
  stackLevels(components);
  const fragile = requiredExactText(value.fragile, "fragile", { max: LIMITS.name });
  if (!components.some((component) => component.name === fragile)) throw new TypeError(`fragile must name a component exactly: ${JSON.stringify(fragile)}`);
  const fragileLabel = requiredText(value.fragileLabel, "fragileLabel", { max: LIMITS.keyLabel });
  const atRiskLabel = requiredText(value.atRiskLabel, "atRiskLabel", { max: LIMITS.keyLabel });
  requireDistinctText([fragileLabel, atRiskLabel], "key labels");
  return { ...presentationText(value), components, fragile, fragileLabel, atRiskLabel };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHouseOfCards({ ...parameters, levels: stackLevels(parameters.components) }, measureText, options);
  return { body: React.createElement(HouseOfCardsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
