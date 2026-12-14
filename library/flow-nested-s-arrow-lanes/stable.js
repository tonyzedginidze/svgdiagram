import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { NestedSArrowLanesBody, layoutNestedSArrowLanes } from "./flow-nested-s-arrow-lanes.jsx";

export const id = "flow-nested-s-arrow-lanes";

const LIMITS = Object.freeze({
  lanes: { min: 1, max: 3 },
  total: { min: 2, max: 5 },
  name: 28,
  label: 24,
  description: 90,
});

const laneProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const flowProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  lanes: {
    type: "array",
    minItems: LIMITS.lanes.min,
    maxItems: LIMITS.lanes.max,
    items: { type: "object", additionalProperties: false, properties: laneProperties, required: ["label", "description", "icon"] },
  },
};

const hubProperties = {
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const flowSchema = (description) => ({ type: "object", additionalProperties: false, description, properties: flowProperties, required: ["name", "lanes"] });

export const systemInstruction = `Show two opposing or reciprocal flows exchanged through one shared center, wound in an S round it: the left flow's arrow lanes run out to the left and the right flow's to the right, each flow with ${LIMITS.lanes.min} to ${LIMITS.lanes.max} parallel lanes and ${LIMITS.total.min} to ${LIMITS.total.max} lanes in all. Use for the supply and demand sides of a marketplace, inbound and outbound logistics, what a team gives and takes, data a platform ingests and serves, requests and responses, or any two counter-flows meeting at one center.
Give the hub an icon for the shared center: a Tabler icon that fits (such as tabler:building-store, tabler:server, tabler:users or tabler:arrows-exchange) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one.
Give the left flow and then the right flow, each with a name of 1 to ${LIMITS.name} characters naming the party or direction, and its lanes in order, each with a label of 1 to ${LIMITS.label} characters naming what moves along that lane, a description of 1 to ${LIMITS.description} characters saying specifically what happens in it, and an icon chosen the same way as the hub's. Lane order carries no rank; never invent numbers.
${presentationInstruction("that names the exchange")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["icon"] },
    left: flowSchema("The flow whose lanes run out to the left."),
    right: flowSchema("The flow whose lanes run out to the right."),
  },
  required: ["hub", "left", "right"],
};

export const options = {
  accents: { type: "colors", count: 2, label: "Flow colors", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validLane(lane, field) {
  requireObject(lane, field);
  requireKnownFields(lane, field, laneProperties);
  return {
    label: requiredText(lane.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(lane.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(lane.icon, `${field}.icon`),
  };
}

function validFlow(flow, field) {
  requireObject(flow, field);
  requireKnownFields(flow, field, flowProperties);
  return {
    name: requiredText(flow.name, `${field}.name`, { max: LIMITS.name }),
    lanes: requireList(flow.lanes, `${field}.lanes`, { ...LIMITS.lanes, noun: "lanes" }).map((lane, index) => validLane(lane, `${field}.lanes[${index}]`)),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = { icon: requiredIcon(value.hub.icon, "hub.icon") };
  const left = validFlow(value.left, "left"), right = validFlow(value.right, "right");
  const total = left.lanes.length + right.lanes.length;
  if (total > LIMITS.total.max) throw new TypeError(`The two flows hold ${total} lanes; give at most ${LIMITS.total.max} in all`);
  requireDistinctText([left.name, right.name], "flow names");
  requireDistinctText([...left.lanes, ...right.lanes].map((lane) => lane.label), "lane labels");
  return { ...presentationText(value), hub, left, right };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutNestedSArrowLanes(parameters, measureText, options);
  return {
    body: React.createElement(NestedSArrowLanesBody, { layout, options, hubIcon: parameters.hub.icon }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
