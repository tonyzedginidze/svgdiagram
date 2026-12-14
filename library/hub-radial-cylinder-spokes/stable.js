import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { RadialCylinderHubBody, layoutRadialCylinderHub } from "./hub-radial-cylinder-spokes.jsx";

export const id = "hub-radial-cylinder-spokes";

const LIMITS = Object.freeze({
  satellites: [4, 8],
  hubLabel: 18,
  title: 24,
  description: 76,
});

export const systemInstruction = `Show a central circular hub surrounded by ${LIMITS.satellites[0]}–${LIMITS.satellites[1]} projected 3D cylinders radiating outward from recessed hub sockets, paired with split left and right detail cards. It suits platform pillars, capability models, security control domains, product ecosystems, and operational hubs where peer capabilities radiate from one core. hub holds the central theme with label (short 1–2 word caption inside the hub, up to ${LIMITS.hubLabel} characters) and icon (a Tabler icon such as tabler:shield-check, tabler:cpu, tabler:bulb, or tabler:world). satellites holds ${LIMITS.satellites[0]}–${LIMITS.satellites[1]} peer spokes arranged clockwise starting top-right. Each satellite has title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn on the cylinder's front cap, such as tabler:api, tabler:activity, tabler:database, or tabler:lock). ${presentationInstruction("that names the central hub or capability model")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.hubLabel),
    icon: textSchema(48),
  },
  required: ["label", "icon"],
  additionalProperties: false,
};

const satelliteSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    satellites: { type: "array", items: satelliteSchema, minItems: LIMITS.satellites[0], maxItems: LIMITS.satellites[1] },
  },
  required: ["hub", "satellites"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    label: requiredText(v.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };
  requireList(v.satellites, "satellites", { min: LIMITS.satellites[0], max: LIMITS.satellites[1], noun: "hub satellites" });
  const satellites = v.satellites.map((satellite, index) => {
    const field = `satellites[${index}]`;
    requireObject(satellite, field);
    requireKnownFields(satellite, field, satelliteSchema.properties);
    return {
      title: requiredText(satellite.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(satellite.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(satellite.icon, `${field}.icon`),
    };
  });
  requireDistinctText(satellites.map((satellite) => satellite.title), "satellites.title");
  return {
    ...presentationText(v),
    hub,
    satellites,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutRadialCylinderHub(parameters, measureText, renderOptions);
  return {
    body: React.createElement(RadialCylinderHubBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
