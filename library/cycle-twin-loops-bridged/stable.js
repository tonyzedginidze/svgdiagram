import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { TwinLoopsBridgedBody, layoutTwinLoopsBridged } from "./cycle-twin-loops-bridged.jsx";

export const id = "cycle-twin-loops-bridged";

const LIMITS = Object.freeze({ perLoop: { min: 2, max: 4 }, name: 18, label: 24, edgeLabel: 28 });

export const systemInstruction = `Show two linked loops that feed each other as two thick segmented rings joined by two crossing bridges in a figure eight: each ring is cut into one numbered segment per stage with the loop's name and icon in its hub, and each bridge carries one handoff from one loop to the other. Use for product discovery and delivery, build and learn, sales and customer success, research and operations, or plan and review.
loops holds exactly two loops, each with a name of 1 to ${LIMITS.name} characters and one icon id: a Tabler icon that fits (such as tabler:bulb, tabler:rocket, tabler:search, tabler:code, tabler:users, tabler:chart-line) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one.
stages holds ${LIMITS.perLoop.min} to ${LIMITS.perLoop.max} stages for each loop, ${LIMITS.perLoop.min * 2} to ${LIMITS.perLoop.max * 2} in all, each with loop, exactly the name of the loop it belongs to, and a short label of 1 to ${LIMITS.label} characters; give each loop's stages in the order they run, starting after the handoff that enters the loop and ending with the stage that hands off to the other loop. Stage numbers derive from that order; do not number labels.
edges holds exactly two handoffs, one from each loop to the other: from and to are the exact loop names, and label of 1 to ${LIMITS.edgeLabel} characters says what passes across, such as validated ideas or usage data. Equal segments show order only, never duration or effort; never invent numbers or dates.
${presentationInstruction("that names the two linked loops")}`;

const loopProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const stageProperties = {
  loop: { type: "string", minLength: 1, maxLength: LIMITS.name },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
};
const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.name },
  to: { type: "string", minLength: 1, maxLength: LIMITS.name },
  label: { type: "string", minLength: 1, maxLength: LIMITS.edgeLabel },
};
const objectOf = (properties) => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    loops: { type: "array", minItems: 2, maxItems: 2, items: objectOf(loopProperties) },
    stages: { type: "array", minItems: LIMITS.perLoop.min * 2, maxItems: LIMITS.perLoop.max * 2, items: objectOf(stageProperties) },
    edges: { type: "array", minItems: 2, maxItems: 2, items: objectOf(edgeProperties) },
  },
  required: ["loops", "stages", "edges"],
};

export const options = {
  accents: { type: "colors", count: 2, label: "Loop colors", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
};

function validLoop(loop, index) {
  const path = `loops[${index}]`;
  requireKnownFields(loop, path, loopProperties);
  return { name: requiredExactText(loop.name, `${path}.name`, { max: LIMITS.name }), icon: requiredIcon(loop.icon, `${path}.icon`) };
}

function loopReference(value, field, names) {
  const name = requiredExactText(value, field, { max: LIMITS.name });
  if (!names.includes(name)) throw new TypeError(`${field} must exactly name one of the loops: ${names.join(", ")}`);
  return name;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const loops = requireList(value.loops, "loops", { min: 2, max: 2, noun: "loops" }).map(validLoop);
  const names = loops.map((loop) => loop.name);
  requireDistinctText(names, "loop names");
  const stages = requireList(value.stages, "stages", { min: LIMITS.perLoop.min * 2, max: LIMITS.perLoop.max * 2, noun: "stages" }).map((stage, index) => {
    const path = `stages[${index}]`;
    requireKnownFields(stage, path, stageProperties);
    return { loop: loopReference(stage.loop, `${path}.loop`, names), label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }) };
  });
  names.forEach((name) => {
    const count = stages.filter((stage) => stage.loop === name).length;
    if (count < LIMITS.perLoop.min || count > LIMITS.perLoop.max) {
      throw new TypeError(`Loop ${name} needs ${LIMITS.perLoop.min} to ${LIMITS.perLoop.max} stages; received ${count}`);
    }
  });
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  const edges = requireList(value.edges, "edges", { min: 2, max: 2, noun: "handoffs" }).map((edge, index) => {
    const path = `edges[${index}]`;
    requireKnownFields(edge, path, edgeProperties);
    const from = loopReference(edge.from, `${path}.from`, names), to = loopReference(edge.to, `${path}.to`, names);
    if (from === to) throw new TypeError(`${path} must hand off from one loop to the other`);
    return { from, to, label: requiredText(edge.label, `${path}.label`, { max: LIMITS.edgeLabel }) };
  });
  if (edges[0].from === edges[1].from) throw new TypeError("edges must hold one handoff in each direction");
  return { ...presentationText(value), loops, stages, edges };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTwinLoopsBridged(parameters, measureText, options);
  return {
    body: React.createElement(TwinLoopsBridgedBody, { layout, options, icons: parameters.loops.map((loop) => loop.icon) }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
