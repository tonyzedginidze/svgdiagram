import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RequestPathBody, layoutRequestPath } from "./architecture-request-path-numbered-hops-labeled-links-logo-nodes.jsx";

export const id = "architecture-request-path-numbered-hops-labeled-links-logo-nodes";

const LIMITS = Object.freeze({ hops: [3, 8], label: 24, description: 28, via: 16 });

export const systemInstruction = `Show the hops one request makes through a system, in order, as a trace: a request through a CDN, gateway, services, and database, an auth or checkout request, or a webhook delivery path.
Give ${LIMITS.hops[0]} to ${LIMITS.hops[1]} hops in the order the request reaches them, each with a label naming the component (such as CDN or Payments API), an optional description of a few words saying what it does there, and one icon id. A hop's optional via says how the request got there from the previous hop: a protocol (such as HTTPS or gRPC) or a time, shown on the link into the hop; the first hop has no previous hop and never has one. Give via for the hops whose protocol or time the request states or the technology makes certain, and omit it otherwise. Times, sizes, and counts come only from the request: never invent them, and never turn a protocol into a time. Keep each label to 1–${LIMITS.label} characters, each description to 1–${LIMITS.description}, and each via to 1–${LIMITS.via}. Optional content is omitted when absent; never supply empty text or null. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the request")}
${NODE_ICON_INSTRUCTION}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hops: {
      type: "array",
      minItems: LIMITS.hops[0],
      maxItems: LIMITS.hops[1],
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          via: { type: "string", minLength: 1, maxLength: LIMITS.via },
        },
        required: ["label", "icon"],
      },
    },
  },
  required: ["hops"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validHop(hop, index) {
  const field = `hops[${index}]`;
  requireObject(hop, field);
  const description = optionalText(hop.description, `${field}.description`, { max: LIMITS.description });
  const via = optionalText(hop.via, `${field}.via`, { max: LIMITS.via });
  if (index === 0 && via !== undefined) throw new TypeError("hops[0].via must be omitted: via labels the link into a hop from the previous one, and the first hop has none; move it to hops[1] or drop it");
  return {
    label: requiredText(hop.label, `${field}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(hop.icon, `${field}.icon`),
    ...(via !== undefined && { via }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.hops, "hops", { min: LIMITS.hops[0], max: LIMITS.hops[1], noun: "hops" });
  return { ...presentationText(value), hops: value.hops.map(validHop) };
}

export async function render({ title, subtext, hops }, { measureText, options }) {
  const layout = layoutRequestPath(hops, measureText, options);
  return {
    body: React.createElement(RequestPathBody, { hops, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
