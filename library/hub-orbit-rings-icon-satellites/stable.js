import React from "react";
import { DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, presentationInstruction, presentationText, requireList, requireObject, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { OrbitBody, layoutOrbit } from "./hub-orbit-rings-icon-satellites.jsx";

export const id = "hub-orbit-rings-icon-satellites";
const LIMITS = Object.freeze({ title: 24, rings: 2, minSatellites: 3, maxSatellites: 10 });
const ITEM_PROPERTIES = Object.freeze({ title: { type: "string", minLength: 1, maxLength: LIMITS.title }, icon: { type: "string", minLength: 1, maxLength: 64 } });

export const systemInstruction = `Show an ecosystem of one central product, platform, company or idea with three to ten named satellites on one or two labeled rings.
Give hub title and supported icon. Give rings as one or two supplied group labels, ordered from inner to outer. Give satellites as a flat list, each with title, supported icon and ring: the exact zero-based index of its supplied ring label. Every ring must contain a satellite. Names and ring labels are 1–24 characters. Use one ring when no separate groups are supplied, labeled with the supplied relationship such as Integrations or Partners. Never invent closeness, priority, dependencies, names or membership. Ring radii and angular positions are schematic; they do not encode quantity, strength or rank. Reject ambiguous duplicate entity names rather than silently merging them.
Icons: use a supported product logo for a named product, company or technology, taking the -light version when light/dark variants exist, such as thesvg-color:slack, thesvg-color:github-light, thesvg-color:stripe, thesvg-color:postgresql or thesvg-color:figma. For other entities use a fitting Tabler icon, such as tabler:users, tabler:database, tabler:mail, tabler:shield-check or tabler:world.
${presentationInstruction("that names the ecosystem")}`;

export const responseSchema = {
  type: "object", properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", properties: ITEM_PROPERTIES, required: ["title", "icon"] },
    rings: { type: "array", minItems: 1, maxItems: LIMITS.rings, items: { type: "string", minLength: 1, maxLength: LIMITS.title } },
    satellites: { type: "array", minItems: LIMITS.minSatellites, maxItems: LIMITS.maxSatellites, items: { type: "object", properties: { ...ITEM_PROPERTIES, ring: { type: "integer", minimum: 0, maximum: LIMITS.rings - 1 } }, required: ["title", "icon", "ring"] } },
  }, required: ["hub", "rings", "satellites"],
};
export const options = {
  ...Object.fromEntries(["colors", "palette", "typography", "iconSize", "iconPaint", "iconShell", "spacing", "finish"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
function validItem(item, field) {
  requireObject(item, field);
  return { title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }), icon: requiredIcon(item.icon, `${field}.icon`) };
}
export function validate(value) {
  requireObject(value, "parameters");
  const hub = validItem(value.hub, "hub");
  requireList(value.rings, "rings", { min: 1, max: LIMITS.rings, noun: "supplied groups" });
  const rings = value.rings.map((ring, index) => requiredText(ring, `rings[${index}]`, { max: LIMITS.title }));
  if (new Set(rings.map(labelComparisonKey)).size !== rings.length) throw new TypeError("Ring labels must be distinct");
  requireList(value.satellites, "satellites", { min: LIMITS.minSatellites, max: LIMITS.maxSatellites, noun: "satellites" });
  const satellites = value.satellites.map((satellite, index) => {
    const item = validItem(satellite, `satellites[${index}]`);
    if (!Number.isInteger(satellite.ring) || satellite.ring < 0 || satellite.ring >= rings.length) throw new TypeError(`satellites[${index}].ring must reference an existing ring`);
    return { ...item, ring: satellite.ring };
  });
  if (new Set([hub, ...satellites].map(item => labelComparisonKey(item.title))).size !== satellites.length + 1) throw new TypeError("Hub and satellite names must be distinct");
  if (rings.some((_, index) => !satellites.some(satellite => satellite.ring === index))) throw new TypeError("Every ring must contain at least one satellite");
  return { ...presentationText(value), hub, rings, satellites };
}
export function render({ title, subtext, hub, rings, satellites }, { measureText, options }) {
  const layout = layoutOrbit(hub, rings, satellites, measureText, options);
  return { body: React.createElement(OrbitBody, { hub, satellites, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
