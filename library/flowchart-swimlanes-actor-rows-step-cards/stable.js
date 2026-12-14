import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, FLOW_NODE_KINDS, validFlowEdge, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SwimlanesBody, layoutSwimlanes, swimlaneRoutes } from "./flowchart-swimlanes-actor-rows-step-cards.jsx";

export const id = "flowchart-swimlanes-actor-rows-step-cards";

const LIMITS = Object.freeze({ lanes: [2, 4], steps: [3, 10], edges: [2, 11], decisions: 2, laneName: 20, id: 24, label: 32, edgeLabel: 12 });

export const systemInstruction = `Show a swimlane flowchart: a process handed between two to four actors (people, teams, or systems), one horizontal lane per actor, with each step placed in the lane of whoever does it, such as an order moving between Customer, Store, and Warehouse, a hiring approval between Candidate, Recruiter, and Hiring manager, or an incident between Monitoring, On-call, and Support.
Give lanes, steps, and edges. Each lane has a short actor name and one icon id; order lanes as the work first reaches them. List ${LIMITS.steps[0]} to ${LIMITS.steps[1]} steps in the order the flow runs; each has a short unique id (such as place-order), a label of a few words, a kind, and lane, the name of its actor's lane exactly as given in lanes. Kinds: start (exactly one, the first step), process (a step), decision (a yes/no question ending in ?, at most ${LIMITS.decisions}), or end (an outcome). Every lane holds at least one step.
Give ${LIMITS.edges[0]} to ${LIMITS.edges[1]} edges. Each edge goes from one step id to a later step id, never back. Start and every process have exactly one outgoing edge, every decision exactly two, and end steps none. For each decision, list first the edge to the step listed right after it and then the other edge, and label both with a short answer such as Yes and No or In stock and Sold out; edges that do not leave a decision have no label. Give each decision two distinct answers. Use supplied facts; never invent numeric thresholds, dates, prices or durations. ${presentationInstruction("that names the flow")}
Icons: use a Tabler icon for each actor (such as tabler:user, tabler:building-store, tabler:truck-delivery, tabler:headset, tabler:server). When an actor is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:stripe, thesvg-color:slack, thesvg-color:github-light).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    lanes: {
      type: "array",
      minItems: LIMITS.lanes[0],
      maxItems: LIMITS.lanes[1],
      items: {
        type: "object",
        properties: { name: { type: "string", maxLength: LIMITS.laneName }, icon: { type: "string", maxLength: 64 } },
        required: ["name", "icon"],
      },
    },
    steps: {
      type: "array",
      minItems: LIMITS.steps[0],
      maxItems: LIMITS.steps[1],
      items: {
        type: "object",
        properties: {
          id: { type: "string", maxLength: LIMITS.id },
          label: { type: "string", maxLength: LIMITS.label },
          kind: { type: "string", enum: FLOW_NODE_KINDS },
          lane: { type: "string", maxLength: LIMITS.laneName },
        },
        required: ["id", "label", "kind", "lane"],
      },
    },
    edges: {
      type: "array",
      minItems: LIMITS.edges[0],
      maxItems: LIMITS.edges[1],
      items: {
        type: "object",
        properties: {
          from: { type: "string", maxLength: LIMITS.id },
          to: { type: "string", maxLength: LIMITS.id },
          label: { type: "string", maxLength: LIMITS.edgeLabel },
        },
        required: ["from", "to"],
      },
    },
  },
  required: ["lanes", "steps", "edges"],
};

export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validLane(lane, index) {
  const field = `lanes[${index}]`;
  requireObject(lane, field);
  return { name: requiredText(lane.name, `${field}.name`, { max: LIMITS.laneName }), icon: requiredIcon(lane.icon, `${field}.icon`) };
}

function validStep(step, index, laneNames) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireChoice(step.kind, `${field}.kind`, FLOW_NODE_KINDS);
  const lane = requiredText(step.lane, `${field}.lane`, { max: LIMITS.laneName });
  if (!laneNames.has(lane)) throw new TypeError(`${field}.lane must be one of the lane names: ${[...laneNames].join(", ")}`);
  return { id: requiredText(step.id, `${field}.id`, { max: LIMITS.id }), label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }), kind: step.kind, lane };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.lanes, "lanes", { min: LIMITS.lanes[0], max: LIMITS.lanes[1], noun: "lanes" });
  requireList(value.steps, "steps", { min: LIMITS.steps[0], max: LIMITS.steps[1], noun: "steps" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const lanes = value.lanes.map(validLane);
  const laneNames = new Set(lanes.map((lane) => lane.name));
  if (laneNames.size !== lanes.length) throw new TypeError("Every lane name must be unique");
  const steps = value.steps.map((step, index) => validStep(step, index, laneNames));
  const kinds = new Map(steps.map((step) => [step.id, step.kind]));
  if (kinds.size !== steps.length) throw new TypeError("Every step id must be unique");
  const edges = value.edges.map((edge, index) => validFlowEdge(edge, index, kinds, { idLength: LIMITS.id, labelLength: LIMITS.edgeLabel }));
  swimlaneRoutes(lanes, steps, edges, LIMITS);
  return { ...presentationText(value), lanes, steps, edges };
}

export function render({ title, subtext, lanes, steps, edges }, { measureText, options }) {
  const layout = layoutSwimlanes({ lanes, steps, edges }, measureText, options, LIMITS);
  return {
    body: React.createElement(SwimlanesBody, { lanes, steps, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
