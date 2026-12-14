import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { EventHubBody, layoutEventHub } from "./architecture-event-hub-broker-bar-topic-pills-logo-nodes.jsx";

export const id = "architecture-event-hub-broker-bar-topic-pills-logo-nodes";

const LIMITS = Object.freeze({ producers: [1, 5], consumers: [1, 5], label: 24, description: 28, topic: 20 });

export const systemInstruction = `Show an event flow through one message broker: producers on the left publish into a central hub, and consumers on the right read from it, such as Kafka, Google Pub/Sub, SNS fanning out to SQS queues, EventBridge, or a webhook gateway. It suits fan-in (many producers, one hub) and fan-out (one producer, many consumers).
Give the hub: a label naming the broker or bus (such as Kafka cluster or Event bus), an optional description of a few words, and one icon id. Give ${LIMITS.producers[0]} to ${LIMITS.producers[1]} producers, the components that publish events, and ${LIMITS.consumers[0]} to ${LIMITS.consumers[1]} consumers, the components that react to them, each in top-to-bottom order with a label naming the component (such as Checkout service or Billing worker), an optional description of a few words, and one icon id. Each producer and consumer may also have a topic, the channel it publishes to or reads from (such as orders.created), drawn on its link; give a topic only when the request names one, and leave it out for a link without one. Keep labels to 1–${LIMITS.label} characters, descriptions to 1–${LIMITS.description}, and topics to 1–${LIMITS.topic}. Optional content is omitted when absent; never supply empty text or null. Never invent counts, amounts, or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the event flow")}
${NODE_ICON_INSTRUCTION}`;

const endpointProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const endpointSchema = (properties = {}) => ({ type: "object", properties: { ...endpointProperties, ...properties }, required: ["label", "icon"] });
const endpointList = ([minItems, maxItems]) => ({ type: "array", minItems, maxItems, items: endpointSchema({ topic: { type: "string", minLength: 1, maxLength: LIMITS.topic } }) });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: endpointSchema(),
    producers: endpointList(LIMITS.producers),
    consumers: endpointList(LIMITS.consumers),
  },
  required: ["hub", "producers", "consumers"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validComponent(component, field) {
  requireObject(component, field);
  const description = optionalText(component.description, `${field}.description`, { max: LIMITS.description });
  return {
    label: requiredText(component.label, `${field}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(component.icon, `${field}.icon`),
  };
}

function validEndpoint(endpoint, field) {
  const valid = validComponent(endpoint, field);
  const topic = optionalText(endpoint.topic, `${field}.topic`, { max: LIMITS.topic });
  return { ...valid, ...(topic !== undefined && { topic }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.producers, "producers", { min: LIMITS.producers[0], max: LIMITS.producers[1], noun: "producers" });
  requireList(value.consumers, "consumers", { min: LIMITS.consumers[0], max: LIMITS.consumers[1], noun: "consumers" });
  return {
    ...presentationText(value),
    hub: validComponent(value.hub, "hub"),
    producers: value.producers.map((producer, index) => validEndpoint(producer, `producers[${index}]`)),
    consumers: value.consumers.map((consumer, index) => validEndpoint(consumer, `consumers[${index}]`)),
  };
}

export function render({ title, subtext, hub, producers, consumers }, { measureText, options }) {
  const layout = layoutEventHub({ hub, producers, consumers }, measureText, options);
  return {
    body: React.createElement(EventHubBody, { hub, producers, consumers, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
