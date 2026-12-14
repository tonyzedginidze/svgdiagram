import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ContextBody, layoutContext } from "./architecture-context-center-system-labeled-relations-logo-nodes.jsx";

export const id = "architecture-context-center-system-labeled-relations-logo-nodes";

const LIMITS = Object.freeze({ actors: [1, 4], externals: [1, 5], label: 24, description: 28, relation: 24 });

export const systemInstruction = `Show a system context diagram: the one system in scope in the middle, the people or clients that use it above, and the external systems it uses or that call it below, every link labeled with what it does, such as a payments platform used by customers and support agents that charges cards through Stripe and sends email through Postmark, or a booking app that a travel agency's system calls.
Give the system as system: a label naming it (such as Checkout platform), an optional description of a few words, and one icon id. Give ${LIMITS.actors[0]} to ${LIMITS.actors[1]} actors, the people or clients that use the system, and ${LIMITS.externals[0]} to ${LIMITS.externals[1]} externals, the other systems around it. Each has a label (such as Customer or Stripe), an optional description of a few words (such as Web and mobile or Card payments), one icon id, and a relation of a few words naming what happens on its link, as a verb phrase (such as Places orders, Charges cards, or Sends email). Actors always start the relation, so their links point toward the system. A link to an external points from the system to it, such as Charges cards; set inbound to true on an external only when it calls the system, such as Sends webhooks, so its link points toward the system. Keep each label and relation to 1–${LIMITS.label} characters and each supplied description to 1–${LIMITS.description} characters. Optional content is omitted when absent; never supply empty text or null, and give inbound only as true. Show only the system, its actors, and its direct neighbors; leave out the system's internal parts. Never invent counts, amounts, or dates. Make every label, description, and relation specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

const satelliteProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  relation: { type: "string", minLength: 1, maxLength: LIMITS.relation },
};

const satelliteSchema = (extraProperties = {}) => ({ type: "object", properties: { ...satelliteProperties, ...extraProperties }, required: ["label", "icon", "relation"] });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    system: { type: "object", properties: { label: satelliteProperties.label, description: satelliteProperties.description, icon: satelliteProperties.icon }, required: ["label", "icon"] },
    actors: { type: "array", minItems: LIMITS.actors[0], maxItems: LIMITS.actors[1], items: satelliteSchema() },
    externals: { type: "array", minItems: LIMITS.externals[0], maxItems: LIMITS.externals[1], items: satelliteSchema({ inbound: { type: "boolean" } }) },
  },
  required: ["system", "actors", "externals"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, field) {
  requireObject(node, field);
  const description = optionalText(node.description, `${field}.description`, { max: LIMITS.description });
  return {
    label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(node.icon, `${field}.icon`),
  };
}

function validActor(actor, index) {
  const field = `actors[${index}]`;
  if (actor?.inbound !== undefined) throw new TypeError(`${field}.inbound is for externals; an actor always starts its relation, so its link points toward the system`);
  return { ...validNode(actor, field), relation: requiredText(actor.relation, `${field}.relation`, { max: LIMITS.relation }) };
}

function validExternal(external, index) {
  const field = `externals[${index}]`;
  const valid = { ...validNode(external, field), relation: requiredText(external.relation, `${field}.relation`, { max: LIMITS.relation }) };
  if (external.inbound !== undefined && external.inbound !== true) throw new TypeError(`${field}.inbound must be true, or left out when the system calls the external`);
  return external.inbound ? { ...valid, inbound: true } : valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireObject(value.system, "system");
  requireList(value.actors, "actors", { min: LIMITS.actors[0], max: LIMITS.actors[1], noun: "actors" });
  requireList(value.externals, "externals", { min: LIMITS.externals[0], max: LIMITS.externals[1], noun: "externals" });
  return { ...presentationText(value), system: validNode(value.system, "system"), actors: value.actors.map(validActor), externals: value.externals.map(validExternal) };
}

export async function render({ title, subtext, system, actors, externals }, { measureText, options }) {
  const layout = layoutContext({ system, actors, externals }, measureText, options);
  return {
    body: React.createElement(ContextBody, { system, actors, externals, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
