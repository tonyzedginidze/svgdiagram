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
import { OrbitalElectronRingsBody, layoutOrbitalElectronRings } from "./hub-orbital-electron-rings.jsx";

export const id = "hub-orbital-electron-rings";

const LIMITS = Object.freeze({
  satellites: [4, 6],
  hubLabel: 20,
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a central hub surrounded by ${LIMITS.satellites[0]}–${LIMITS.satellites[1]} interdependent domains as four interwoven tilted elliptical orbits carrying dimensional satellite spheres around a central medallion, flanked by balanced left and right detail cards. It suits platform ecosystems, core-and-capability models, zero-trust architectures, and multi-domain operating frameworks. hub holds the central unifying core with label (short 1–2 word title inside the center medallion, up to ${LIMITS.hubLabel} characters) and icon (a Tabler icon such as tabler:cpu, tabler:hexagon, or tabler:atom). satellites holds ${LIMITS.satellites[0]}–${LIMITS.satellites[1]} surrounding domains, each with title (up to ${LIMITS.title} characters), description (concise explanation on the paired side card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn inside the satellite sphere, such as tabler:shield-lock, tabler:database, tabler:code, tabler:activity, tabler:world, or tabler:chart-pie). Never invent numbers or percentages not in the request. ${presentationInstruction("that names the hub and its surrounding domains")}`;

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

  requireList(v.satellites, "satellites", { min: LIMITS.satellites[0], max: LIMITS.satellites[1], noun: "orbital satellites" });
  const satellites = v.satellites.map((sat, index) => {
    const field = `satellites[${index}]`;
    requireObject(sat, field);
    requireKnownFields(sat, field, satelliteSchema.properties);
    return {
      title: requiredText(sat.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(sat.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(sat.icon, `${field}.icon`),
    };
  });

  requireDistinctText(satellites.map((s) => s.title), "satellites.title");

  return {
    ...presentationText(v),
    hub,
    satellites,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutOrbitalElectronRings(parameters, measureText, renderOptions);
  return {
    body: React.createElement(OrbitalElectronRingsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
