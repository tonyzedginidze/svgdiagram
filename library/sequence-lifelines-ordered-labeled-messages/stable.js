import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, nodeIds, nodeSchema, presentationInstruction, presentationText, requireChoice,
  requireList, requireObject, requiredText, validNode,
} from "svgdiagram-ai/kit";
import { MESSAGE_KINDS, SequenceBody, layoutSequence } from "./sequence-lifelines-ordered-labeled-messages.jsx";

export const id = "sequence-lifelines-ordered-labeled-messages";

const LIMITS = Object.freeze({ participants: [2, 6], messages: [2, 14], id: 24, label: 24, description: 28, messageLabel: 28 });

export const systemInstruction = `Show a sequence diagram: who talks to whom, in what order, such as an API call, a login or payment flow, or a handoff between teams. Participants stand side by side with a lifeline under each, and messages run down the page between lifelines in the order they happen.
Give ${LIMITS.participants[0]} to ${LIMITS.participants[1]} participants, in the order they should stand from left to right, the one that starts the exchange first. Each has a short unique id (such as browser), a label of 1–${LIMITS.label} characters naming it (such as Web app or Payment API), an optional description of 1–${LIMITS.description} characters, and one icon id. Give ${LIMITS.messages[0]}–${LIMITS.messages[1]} messages in the order they happen, top to bottom. Each goes from one participant id to a different participant id and has a label of 1–${LIMITS.messageLabel} characters saying what is sent (such as POST /orders or token issued), and an optional kind: call (the default, a solid line) or reply (a dashed line answering an earlier call). A reply goes from the participant that received a call back to the one that sent it, and comes after that call. The first message is a call, and every participant takes part in at least one message. A participant never sends a message to itself. Optional content is omitted when absent; never supply empty text or null. Never invent counts, amounts, rates or dates. Make every label specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the exchange")}
${NODE_ICON_INSTRUCTION}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    participants: { type: "array", minItems: LIMITS.participants[0], maxItems: LIMITS.participants[1], items: nodeSchema(LIMITS) },
    messages: {
      type: "array",
      minItems: LIMITS.messages[0],
      maxItems: LIMITS.messages[1],
      items: {
        type: "object",
        properties: {
          from: { type: "string", minLength: 1, maxLength: LIMITS.id },
          to: { type: "string", minLength: 1, maxLength: LIMITS.id },
          label: { type: "string", minLength: 1, maxLength: LIMITS.messageLabel },
          kind: { type: "string", enum: MESSAGE_KINDS },
        },
        required: ["from", "to", "label"],
      },
    },
  },
  required: ["participants", "messages"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  lineWeight: LINE_STYLE_OPTIONS.lineWeight,
  accent: { type: "color", label: "Accent", optional: true },
};

function validMessage(message, index, ids) {
  const field = `messages[${index}]`;
  requireObject(message, field);
  const from = requiredText(message.from, `${field}.from`, { max: LIMITS.id }), to = requiredText(message.to, `${field}.to`, { max: LIMITS.id });
  for (const end of [from, to]) if (!ids.has(end)) throw new TypeError(`${field} names ${end}, which is not a participant id`);
  if (from === to) throw new TypeError(`${field} must go between two different participants`);
  const kind = message.kind === undefined ? "call" : requireChoice(message.kind, `${field}.kind`, MESSAGE_KINDS);
  return { from, to, label: requiredText(message.label, `${field}.label`, { max: LIMITS.messageLabel }), kind };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.participants, "participants", { min: LIMITS.participants[0], max: LIMITS.participants[1], noun: "participants" });
  requireList(value.messages, "messages", { min: LIMITS.messages[0], max: LIMITS.messages[1], noun: "messages" });
  const participants = value.participants.map((participant, index) => validNode(participant, `participants[${index}]`, LIMITS));
  const ids = nodeIds(participants);
  const messages = value.messages.map((message, index) => validMessage(message, index, ids));
  messages.forEach((message, index) => {
    if (message.kind !== "reply") return;
    const answered = messages.slice(0, index).some((earlier) => earlier.kind === "call" && earlier.from === message.to && earlier.to === message.from);
    if (!answered) throw new TypeError(`messages[${index}] is a reply from ${message.from} to ${message.to}, but no earlier call goes from ${message.to} to ${message.from}`);
  });
  if (messages[0].kind !== "call") throw new TypeError("The first message must be a call");
  for (const participant of participants) {
    if (!messages.some((message) => message.from === participant.id || message.to === participant.id)) throw new TypeError(`Participant ${participant.id} takes part in no message; add one or remove it`);
  }
  return { ...presentationText(value), participants, messages };
}

export function render({ title, subtext, participants, messages }, { measureText, options }) {
  const layout = layoutSequence({ participants, messages }, measureText, options);
  return {
    body: React.createElement(SequenceBody, { participants, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
