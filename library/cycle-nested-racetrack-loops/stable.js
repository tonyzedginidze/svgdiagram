import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { NestedRacetrackLoopsBody, layoutNestedRacetrackLoops } from "./cycle-nested-racetrack-loops.jsx";

export const id = "cycle-nested-racetrack-loops";

const LIMITS = Object.freeze({ loops: { min: 2, max: 5 }, title: 26, description: 48, center: 28 });

export const systemInstruction =
  `Show ${LIMITS.loops.min} to ${LIMITS.loops.max} nested feedback loops of widening scope around one shared core as concentric racetrack bands: each loop starts at a numbered tab on the left, runs right, turns round and comes back to end in an arrowhead just above where it began, every wider loop wrapping the narrower ones, with each loop's one-line note beside its tab and the core named inside the innermost loop. ` +
  "Suits operating and planning cadences (daily, weekly, monthly, quarterly), learning and feedback loops of increasing scope (code review, release, product strategy), customer feedback rings from support to roadmap, and control loops from shop floor to board. " +
  "Give the loops in order from the innermost, narrowest or most frequent one to the outermost, widest or least frequent one. " +
  `Each loop has a title of 1 to ${LIMITS.title} characters naming the loop (such as Weekly team review) and a description of 1 to ${LIMITS.description} characters saying specifically what that loop checks or decides. ` +
  `Give center, 1 to ${LIMITS.center} characters, naming what every loop serves (such as Company goals or Customer value). ` +
  "The loops' lengths and spacing are schematic and show nesting only, never duration, frequency or effort; never invent numbers, dates or durations. " +
  presentationInstruction("that names the loops");

const loopProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    loops: {
      type: "array",
      minItems: LIMITS.loops.min,
      maxItems: LIMITS.loops.max,
      items: { type: "object", additionalProperties: false, properties: loopProperties, required: ["title", "description"] },
    },
  },
  required: ["center", "loops"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validLoop(loop, index) {
  const path = `loops[${index}]`;
  requireObject(loop, path);
  requireKnownFields(loop, path, loopProperties);
  return {
    title: requiredText(loop.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(loop.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const loops = requireList(value.loops, "loops", { ...LIMITS.loops, noun: "loops" }).map(validLoop);
  requireDistinctText(loops.map((loop) => loop.title), "loop titles");
  const center = requiredText(value.center, "center", { max: LIMITS.center });
  return { ...presentationText(value), center, loops };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutNestedRacetrackLoops(parameters, measureText, options, localize);
  return {
    body: React.createElement(NestedRacetrackLoopsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
