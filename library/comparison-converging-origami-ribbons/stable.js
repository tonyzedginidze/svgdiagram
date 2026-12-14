import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ConvergingOrigamiRibbonsBody, layoutConvergingOrigamiRibbons } from "./comparison-converging-origami-ribbons.jsx";

export const id = "comparison-converging-origami-ribbons";

const LIMITS = Object.freeze({
  center: 28,
  callouts: { min: 1, max: 2 },
  title: 32,
  description: 108,
});

const calloutProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

const sideProperties = {
  icon: { type: "string", minLength: 1, maxLength: 64 },
  callouts: {
    type: "array",
    minItems: LIMITS.callouts.min,
    maxItems: LIMITS.callouts.max,
    description: "One or two titled callout blocks placed above and below this side's ribbon.",
    items: {
      type: "object",
      additionalProperties: false,
      properties: calloutProperties,
      required: Object.keys(calloutProperties),
    },
  },
};

export const systemInstruction = `Compare two opposing sides, options, or forces converging on one central decision or subject, drawn as two folded-paper origami zigzag ribbons pointing from left and right toward a slanted center block. Use for build-versus-buy trade-offs, pros and cons, competing architectural choices, or opposing strategic pressures.
Give a short center label of 1 to ${LIMITS.center} characters naming the shared decision or subject.
For both left and right sides, give one icon id and ${LIMITS.callouts.min} to ${LIMITS.callouts.max} callouts. Each callout has a title of 1 to ${LIMITS.title} characters and a specific, informative description of 1 to ${LIMITS.description} characters. Callout titles on the same side differ from each other. Never invent numbers, percentages, or dates that were not supplied.
Icons: use a Tabler icon that fits the side (such as tabler:tools, tabler:cloud-check, tabler:thumb-up, tabler:thumb-down, tabler:shield-check, tabler:alert-triangle, tabler:bolt, tabler:scale), or a thesvg-color logo (using the -light variant when available) when a side is a named product, company, or technology.
${presentationInstruction("that names the two-sided comparison")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: {
      type: "string",
      minLength: 1,
      maxLength: LIMITS.center,
      description: "Short label drawn inside the slanted central subject or decision block.",
    },
    left: {
      type: "object",
      additionalProperties: false,
      description: "Left converging ribbon and its callouts.",
      properties: sideProperties,
      required: Object.keys(sideProperties),
    },
    right: {
      type: "object",
      additionalProperties: false,
      description: "Right converging ribbon and its callouts.",
      properties: sideProperties,
      required: Object.keys(sideProperties),
    },
  },
  required: ["center", "left", "right"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accents: { type: "colors", count: 2, label: "Ribbon accents", optional: true },
};

function validCallout(callout, path) {
  requireObject(callout, path);
  requireKnownFields(callout, path, calloutProperties);
  return {
    title: requiredText(callout.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(callout.description, `${path}.description`, { max: LIMITS.description }),
  };
}

function validSide(side, sideName) {
  requireObject(side, sideName);
  requireKnownFields(side, sideName, sideProperties);
  const callouts = requireList(side.callouts, `${sideName}.callouts`, { ...LIMITS.callouts, noun: "callouts" })
    .map((callout, index) => validCallout(callout, `${sideName}.callouts[${index}]`));
  requireDistinctText(callouts.map((callout) => callout.title), `${sideName} callout titles`);
  return {
    icon: requiredIcon(side.icon, `${sideName}.icon`),
    callouts,
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: LIMITS.center }),
    left: validSide(value.left, "left"),
    right: validSide(value.right, "right"),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutConvergingOrigamiRibbons(parameters, measureText, options);
  return {
    body: React.createElement(ConvergingOrigamiRibbonsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
