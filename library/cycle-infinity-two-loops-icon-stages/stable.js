import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { InfinityBody, layoutInfinity } from "./cycle-infinity-two-loops-icon-stages.jsx";

export const id = "cycle-infinity-two-loops-icon-stages";

const LIMITS = Object.freeze({ loop: 20, minPerLoop: 2, maxPerLoop: 4, title: 24, description: 72 });
const LOOP_IDS = Object.freeze(["first", "second"]);

export const systemInstruction = `Show a two-loop cycle shaped like an infinity sign: two phases that feed each other forever, each with its own stages, such as DevOps (plan, code, build, test, then release, deploy, operate, monitor), build and learn, design and deliver, sell and serve, or train and deploy a model. The path is one continuous cycle through both phases; the crossing is an overpass, not a branch or a separate transition stage.
Give loops: the names of the two phases in travel order, 1–20 characters each (such as Dev and Ops, or Build and Run). Give four to eight stages in travel order: first all stages of the first loop, then all stages of the second, two to four per loop. For each stage give its loop (first or second), a title of 1–24 characters, an optional description of 1–72 characters, and one icon id. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the cycle")} Never invent numbers.
Icons: use a Tabler icon that fits the stage (such as tabler:list-check, tabler:code, tabler:package, tabler:test-pipe, tabler:rocket, tabler:server, tabler:activity). When a stage is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:github-light, thesvg-color:docker, thesvg-color:kubernetes).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    loops: { type: "array", minItems: 2, maxItems: 2, items: { type: "string", maxLength: LIMITS.loop } },
    stages: {
      type: "array",
      minItems: LIMITS.minPerLoop * 2,
      maxItems: LIMITS.maxPerLoop * 2,
      items: {
        type: "object",
        properties: {
          loop: { type: "string", enum: LOOP_IDS },
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
          icon: { type: "string", maxLength: 64 },
        },
        required: ["loop", "title", "icon"],
      },
    },
  },
  required: ["loops", "stages"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  if (!LOOP_IDS.includes(stage.loop)) throw new TypeError(`${field}.loop must be first or second`);
  const description = optionalText(stage.description, `${field}.description`, { max: LIMITS.description });
  return {
    loop: stage.loop,
    title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.loops, "loops", { min: 2, max: 2, noun: "loop names" });
  const loops = value.loops.map((name, index) => requiredText(name, `loops[${index}]`, { max: LIMITS.loop }));
  requireList(value.stages, "stages", { min: LIMITS.minPerLoop * 2, max: LIMITS.maxPerLoop * 2, noun: "stages" });
  const stages = value.stages.map(validStage);
  const firstCount = stages.findIndex((stage) => stage.loop === "second");
  if (firstCount === -1 || stages.slice(firstCount).some((stage) => stage.loop === "first")) {
    throw new TypeError("List every stage of the first loop before the stages of the second loop");
  }
  for (const count of [firstCount, stages.length - firstCount]) {
    if (count < LIMITS.minPerLoop || count > LIMITS.maxPerLoop) throw new TypeError(`Each loop must hold ${LIMITS.minPerLoop}–${LIMITS.maxPerLoop} stages`);
  }
  return { ...presentationText(value), loops, stages };
}

export function render({ title, subtext, loops, stages }, { measureText, options }) {
  const layout = layoutInfinity(loops, stages, measureText, options);
  return {
    body: React.createElement(InfinityBody, { stages, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
