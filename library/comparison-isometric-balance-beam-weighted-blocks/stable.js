import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { BALANCE_TILT, BalanceBody, layoutBalance } from "./comparison-isometric-balance-beam-weighted-blocks.jsx";

export const id = "comparison-isometric-balance-beam-weighted-blocks";

const LIMITS = Object.freeze({ traits: { min: 2, max: 4 }, value: { min: 1, max: 5 }, name: 20, label: 26 });

export const systemInstruction =
  "Show two options or positions weighed against each other on a solid balance, such as pros against cons, build against buy, or benefits against risks. " +
  `Give left and right, each with a name up to ${LIMITS.name} characters and ${LIMITS.traits.min} to ${LIMITS.traits.max} traits: the reasons that weigh on that side, each a label up to ${LIMITS.label} characters and a whole-number weight value from ${LIMITS.value.min} (minor) to ${LIMITS.value.max} (decisive). ` +
  "Each trait is drawn as a block whose height is exactly its weight; the side totals are summed and the heavier side drops, " +
  `${BALANCE_TILT.degreesPerPoint}° per point of difference up to ${BALANCE_TILT.maxDegrees}°, level when the totals are equal. ` +
  "Use only explicitly supplied weights on the same declared scale; never invent, estimate or adjust weights to force a verdict. " +
  presentationInstruction("that names the decision");

const traitProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: LIMITS.value.min, maximum: LIMITS.value.max },
};

const sideProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  traits: {
    type: "array",
    minItems: LIMITS.traits.min,
    maxItems: LIMITS.traits.max,
    items: { type: "object", additionalProperties: false, properties: traitProperties, required: ["label", "value"] },
  },
};

const sideSchema = { type: "object", additionalProperties: false, properties: sideProperties, required: ["name", "traits"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, left: sideSchema, right: sideSchema },
  required: ["left", "right"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validSide(side, path) {
  requireObject(side, path);
  requireKnownFields(side, path, sideProperties);
  const traits = requireList(side.traits, `${path}.traits`, { ...LIMITS.traits, noun: "traits" }).map((trait, index) => {
    const field = `${path}.traits[${index}]`;
    requireObject(trait, field);
    requireKnownFields(trait, field, traitProperties);
    if (!Number.isInteger(trait.value) || trait.value < LIMITS.value.min || trait.value > LIMITS.value.max) {
      throw new TypeError(`${field}.value must be a whole number from ${LIMITS.value.min} to ${LIMITS.value.max}`);
    }
    return { label: requiredText(trait.label, `${field}.label`, { max: LIMITS.label }), value: trait.value };
  });
  requireDistinctText(traits.map((trait) => trait.label), `${path} trait labels`);
  return { name: requiredText(side.name, `${path}.name`, { max: LIMITS.name }), traits };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const left = validSide(value.left, "left"), right = validSide(value.right, "right");
  requireDistinctText([left.name, right.name], "side names");
  return { ...presentationText(value), left, right };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBalance(parameters, measureText, options, localize);
  return {
    body: React.createElement(BalanceBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
