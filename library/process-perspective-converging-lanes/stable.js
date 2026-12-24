import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { PerspectiveConvergingLanesBody, layoutPerspectiveConvergingLanes } from "./process-perspective-converging-lanes.jsx";

export const id = "process-perspective-converging-lanes";

const LIMITS = Object.freeze({
  inputs: [3, 5],
  inputTitle: 24,
  inputDescription: 76,
  cardTitle: 26,
  cardDescription: 112,
  unit: 10,
  minShare: 0.08,
});

export const systemInstruction = `Show a multi-stream convergence flow where ${LIMITS.inputs[0]}–${LIMITS.inputs[1]} parallel input streams fold inward through darkened perspective trapezoids into one unified multi-stripe arrow pointing to a single outcome, framed by a synthesis/process card above the shaft and an optional context note below. It suits multi-channel pipeline consolidation, customer signal synthesis, revenue aggregation, and operational input convergence. inputs holds ${LIMITS.inputs[0]}–${LIMITS.inputs[1]} streams ordered top to bottom, each with title (up to ${LIMITS.inputTitle} characters), description (up to ${LIMITS.inputDescription} characters), icon (a Tabler icon such as tabler:world-search, tabler:users-group, tabler:bolt, or tabler:target-arrow), and optional numeric value (positive; supply value on every input or on none, and never invent numbers not in the request). Optional prefix and suffix format supplied values (such as "$" and "M"). process holds the synthesis/conversion block above the arrow shaft (title up to ${LIMITS.cardTitle} characters, description up to ${LIMITS.cardDescription} characters). Optional note holds a second context block below the shaft (same fields). outcome holds the unified result at the arrow tip (title up to ${LIMITS.cardTitle} characters, description up to ${LIMITS.cardDescription} characters). ${presentationInstruction("that names the convergence flow")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const inputSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.inputTitle),
    description: textSchema(LIMITS.inputDescription),
    icon: textSchema(48),
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

const cardSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.cardTitle),
    description: textSchema(LIMITS.cardDescription),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputs: { type: "array", items: inputSchema, minItems: LIMITS.inputs[0], maxItems: LIMITS.inputs[1] },
    process: cardSchema,
    note: cardSchema,
    outcome: cardSchema,
    prefix: { type: "string", maxLength: LIMITS.unit },
    suffix: { type: "string", maxLength: LIMITS.unit },
  },
  required: ["inputs", "process", "outcome"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validateCard(card, field) {
  requireObject(card, field);
  requireKnownFields(card, field, cardSchema.properties);
  return {
    title: requiredText(card.title, `${field}.title`, { max: LIMITS.cardTitle }),
    description: requiredText(card.description, `${field}.description`, { max: LIMITS.cardDescription }),
  };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  requireList(v.inputs, "inputs", { min: LIMITS.inputs[0], max: LIMITS.inputs[1], noun: "input streams" });
  const inputs = v.inputs.map((item, index) => {
    const field = `inputs[${index}]`;
    requireObject(item, field);
    requireKnownFields(item, field, inputSchema.properties);
    const out = {
      title: requiredText(item.title, `${field}.title`, { max: LIMITS.inputTitle }),
      description: requiredText(item.description, `${field}.description`, { max: LIMITS.inputDescription }),
      icon: requiredIcon(item.icon, `${field}.icon`),
    };
    if (item.value !== undefined) {
      out.value = requiredNumber(item.value, `${field}.value`, { positive: true });
    }
    return out;
  });

  requireAllOrNone(inputs, "value", "inputs[].value must be supplied for every input or for none");
  const hasValues = inputs[0].value !== undefined;
  if (hasValues) {
    const total = sumAmounts(inputs.map((i) => i.value));
    if (!Number.isFinite(total) || total <= 0) {
      throw new TypeError("inputs[].value sum must be a positive finite number");
    }
    for (let i = 0; i < inputs.length; i += 1) {
      if (inputs[i].value / total < LIMITS.minShare) {
        throw new TypeError(`inputs[${i}].value share (${((inputs[i].value / total) * 100).toFixed(1)}%) is below the ${(LIMITS.minShare * 100).toFixed(0)}% minimum required to draw a distinct proportional stripe`);
      }
    }
  }

  requireDistinctText(inputs.map((item) => item.title), "inputs.title");

  const process = validateCard(v.process, "process");
  const outcome = validateCard(v.outcome, "outcome");
  const note = v.note !== undefined ? validateCard(v.note, "note") : undefined;

  const prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.unit });
  const suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.unit });
  if ((prefix !== undefined || suffix !== undefined) && !hasValues) {
    throw new TypeError("prefix and suffix require inputs[].value to be supplied");
  }

  const out = {
    ...presentationText(v),
    inputs,
    process,
    outcome,
  };
  if (note !== undefined) out.note = note;
  if (prefix !== undefined) out.prefix = prefix;
  if (suffix !== undefined) out.suffix = suffix;
  return out;
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutPerspectiveConvergingLanes(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(PerspectiveConvergingLanesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
