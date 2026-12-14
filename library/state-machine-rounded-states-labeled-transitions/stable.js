import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, graphDepth, nodeIds, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireChoice, requireList, requireObject, requiredText, validEdges,
} from "svgdiagram-ai/kit";
import { StateMachineBody, layoutStateMachine } from "./state-machine-rounded-states-labeled-transitions.jsx";

export const id = "state-machine-rounded-states-labeled-transitions";

const STATE_KINDS = Object.freeze(["start", "state", "end"]);
const LIMITS = Object.freeze({ states: [3, 10], transitions: [3, 16], startMarkers: 1, endMarkers: 2, linksPerState: 5, layers: 6, id: 24, name: 24, description: 28, edgeLabel: 18 });

export const systemInstruction = `Show a state machine: the states a thing can be in and the transitions that move it between them, such as an order lifecycle, a ticket status, a subscription, or a device mode. Transitions may return to an earlier state.
Give ${LIMITS.states[0]} to ${LIMITS.states[1]} states, in the order they first appear in the flow. Each has a short unique id (such as paid), a kind, and for kind state a name of 1–${LIMITS.name} characters (such as Payment received or Shipped) and an optional description of 1–${LIMITS.description} characters. A start marker (at most ${LIMITS.startMarkers}) shows where the machine begins and an end marker (at most ${LIMITS.endMarkers}) where it finishes; a marker has only an id and its kind and never a name or a description. Give the start marker exactly one transition, to the first state, and no transition into it, and give every end marker at least one transition into it and none out of it.
Give ${LIMITS.transitions[0]}–${LIMITS.transitions[1]} transitions, each from one state id to another state id. Two states may have one transition each way, but never two transitions in the same direction between the same states and never a transition from a state to itself. Each state has at most ${LIMITS.linksPerState} transitions, counting those leaving and entering it, and no chain of transitions runs through more than ${LIMITS.layers} states in a row (a loop's closing transition does not count). Preserve every supplied state and transition; never merge states, redirect transitions or delete them to fit the drawing. A transition may carry a label of 1–${LIMITS.edgeLabel} characters naming the event or condition that causes it (such as pay or timeout); give a label on every transition except the one leaving the start marker, or on none. Optional content is omitted when absent; never supply empty text or null. Never invent counts, amounts, rates or dates. Make every name and label specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the thing whose states are shown")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    states: {
      type: "array",
      minItems: LIMITS.states[0],
      maxItems: LIMITS.states[1],
      items: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1, maxLength: LIMITS.id },
          kind: { type: "string", enum: STATE_KINDS },
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["id", "kind"],
      },
    },
    transitions: {
      type: "array",
      minItems: LIMITS.transitions[0],
      maxItems: LIMITS.transitions[1],
      items: {
        type: "object",
        properties: {
          from: { type: "string", minLength: 1, maxLength: LIMITS.id },
          to: { type: "string", minLength: 1, maxLength: LIMITS.id },
          label: { type: "string", minLength: 1, maxLength: LIMITS.edgeLabel },
        },
        required: ["from", "to"],
      },
    },
  },
  required: ["states", "transitions"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["iconShape", "iconSize", "iconPaint", "iconShell"].includes(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validState(state, index) {
  const field = `states[${index}]`;
  requireObject(state, field);
  const kind = requireChoice(state.kind, `${field}.kind`, STATE_KINDS);
  const stateId = requiredText(state.id, `${field}.id`, { max: LIMITS.id });
  if (kind !== "state") {
    for (const key of ["name", "description"]) if (state[key] !== undefined) throw new TypeError(`${field} is a ${kind} marker and draws no ${key}; remove it`);
    return { id: stateId, kind };
  }
  const description = optionalText(state.description, `${field}.description`, { max: LIMITS.description });
  return { id: stateId, kind, name: requiredText(state.name, `${field}.name`, { max: LIMITS.name }), ...(description !== undefined && { description }) };
}

function requireMarkerLinks(states, transitions) {
  for (const marker of states.filter((state) => state.kind !== "state")) {
    const leaving = transitions.filter((transition) => transition.from === marker.id).length;
    const entering = transitions.filter((transition) => transition.to === marker.id).length;
    if (marker.kind === "start" && (leaving !== 1 || entering)) throw new TypeError(`Start marker ${marker.id} needs exactly one transition out of it and none into it`);
    if (marker.kind === "end" && (!entering || leaving)) throw new TypeError(`End marker ${marker.id} needs at least one transition into it and none out of it`);
  }
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.states, "states", { min: LIMITS.states[0], max: LIMITS.states[1], noun: "states" });
  requireList(value.transitions, "transitions", { min: LIMITS.transitions[0], max: LIMITS.transitions[1], noun: "transitions" });
  const states = value.states.map(validState);
  for (const [kind, max] of [["start", LIMITS.startMarkers], ["end", LIMITS.endMarkers]]) {
    if (states.filter((state) => state.kind === kind).length > max) throw new TypeError(`states holds more than ${max} ${kind} ${max === 1 ? "marker" : "markers"}`);
  }
  if (states.filter((state) => state.kind === "state").length < 2) throw new TypeError("states needs at least two states with names");
  const transitions = validEdges(value.transitions, nodeIds(states), LIMITS, { labelled: true, both: true, name: "transitions" });
  requireMarkerLinks(states, transitions);
  const kinds = new Map(states.map((state) => [state.id, state.kind]));
  for (const transition of transitions) {
    if (kinds.get(transition.from) === "start" && transition.label !== undefined) throw new TypeError(`The transition leaving start marker ${transition.from} has no event; remove its label`);
  }
  requireAllOrNone(transitions.filter((transition) => kinds.get(transition.from) !== "start"), "label", "Give a label on every transition except the one leaving the start marker, or on none");
  for (const state of states) {
    const links = transitions.filter((transition) => transition.from === state.id || transition.to === state.id).length;
    if (!links) throw new TypeError(`State ${state.id} has no transition; this composition requires an explicit transition for each state`);
    if (links > LIMITS.linksPerState) throw new TypeError(`State ${state.id} has ${links} transitions; at most ${LIMITS.linksPerState} can be drawn clearly in this composition; preserve the supplied relationships`);
  }
  const layers = graphDepth(transitions);
  if (layers > LIMITS.layers) throw new TypeError(`The transitions chain ${layers} states in a row; at most ${LIMITS.layers} can be drawn compactly in this composition; preserve the supplied relationships`);
  return { ...presentationText(value), states, transitions };
}

export async function render({ title, subtext, states, transitions }, { measureText, options }) {
  const layout = await layoutStateMachine({ states, transitions }, measureText, options);
  return {
    body: React.createElement(StateMachineBody, { states, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
