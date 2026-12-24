import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { JarStonesBody, MINIMUM_SHARE, layoutJarStones } from "./chart-jar-rocks-pebbles-sand-capacity.jsx";

export const id = "chart-jar-rocks-pebbles-sand-capacity";

const LIMITS = Object.freeze({ layers: 3, label: 24, description: 72, unit: 16, capacityLabel: 28, remainingLabel: 24 });

export const systemInstruction = `Show how one fixed capacity is filled in priority order as a glass jar: big rocks first at the bottom, then pebbles, then sand, each layer exactly as tall as its share of the capacity, with the unused room left empty below the jar's capacity line. Rocks and pebbles are drawn as counted stones and sand as fine grains. Use it for time per week by priority, budget by must-have, nice-to-have and filler items, sprint points by committed, stretch and small tasks, or portfolio capacity by strategic bets, improvements and upkeep.
Give unit, up to ${LIMITS.unit} characters, such as hours or USD thousands. Give capacity, the supplied total the jar holds, and capacityLabel, up to ${LIMITS.capacityLabel} characters, naming it (such as Working week). Give remainingLabel, up to ${LIMITS.remainingLabel} characters, naming the capacity left unused (such as Unplanned).
Give exactly ${LIMITS.layers} layers in this order: the big rocks (most important), the pebbles (important but secondary), and the sand (filler). Each has a distinct label up to ${LIMITS.label} characters, a supplied value of zero or more in the unit, and a description up to ${LIMITS.description} characters saying specifically what belongs in it. The values together must not exceed capacity; a nonzero value must be at least ${MINIMUM_SHARE * 100}% of capacity. Use only supplied numbers; never invent, round or rescale them.
${presentationInstruction("that names the capacity being planned")}`;

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", minimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What the values measure, such as hours." },
    capacity: { type: "number", exclusiveMinimum: 0, description: "Supplied total the jar holds up to its capacity line; the layers together are at most this." },
    capacityLabel: { type: "string", minLength: 1, maxLength: LIMITS.capacityLabel },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.remainingLabel },
    layers: {
      type: "array", minItems: LIMITS.layers, maxItems: LIMITS.layers, description: "Rocks, then pebbles, then sand.",
      items: { type: "object", additionalProperties: false, properties: layerProperties, required: ["label", "value", "description"] },
    },
  },
  required: ["unit", "capacity", "capacityLabel", "remainingLabel", "layers"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validLayer(layer, index, capacity) {
  const path = `layers[${index}]`;
  requireObject(layer, path);
  requireKnownFields(layer, path, layerProperties);
  const value = requiredNumber(layer.value, `${path}.value`, { min: 0 });
  if (value > 0 && value < capacity * MINIMUM_SHARE) throw new TypeError(`${path}.value ${value} is under ${MINIMUM_SHARE * 100}% of capacity ${capacity}, too thin a layer to draw`);
  return {
    label: requiredText(layer.label, `${path}.label`, { max: LIMITS.label }),
    value,
    description: requiredText(layer.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const capacity = requiredNumber(value.capacity, "capacity", { min: 0 });
  if (capacity === 0) throw new TypeError("capacity must be greater than 0");
  const capacityLabel = requiredText(value.capacityLabel, "capacityLabel", { max: LIMITS.capacityLabel });
  const remainingLabel = requiredText(value.remainingLabel, "remainingLabel", { max: LIMITS.remainingLabel });
  const layers = requireList(value.layers, "layers", { min: LIMITS.layers, max: LIMITS.layers, noun: "layers" }).map((layer, index) => validLayer(layer, index, capacity));
  requireDistinctText(layers.map((layer) => layer.label), "layer labels");
  const filled = sumAmounts(layers.map((layer) => layer.value));
  if (filled > capacity) throw new TypeError(`layers total ${filled}, above capacity ${capacity}; give a capacity at least as large as the layers together`);
  return { ...presentationText(value), unit, capacity, capacityLabel, remainingLabel, layers };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJarStones(parameters, measureText, options, localize);
  return { body: React.createElement(JarStonesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
