import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { BorromeanRingsBody, layoutBorromeanRings } from "./cycle-borromean-arrow-rings.jsx";

export const id = "cycle-borromean-arrow-rings";

const LIMITS = Object.freeze({ drivers: 3, hub: 28, title: 24, description: 64 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const hubFields = { title: text(LIMITS.hub), icon: text(64) };
const driverFields = { title: text(LIMITS.title), description: text(LIMITS.description), icon: text(64) };

export const systemInstruction = `Show three self-reinforcing drivers of one shared aim as three clockwise ring arrows interlocked like Borromean rings: each driver loops back on itself, every ring passes over one neighbour and under the other, and no two rings hold together without the third. Use for growth loops (acquisition, engagement, retention), the three pillars of a resilient team (skills, trust, process), or the forces behind a habit (cue, routine, reward). Give hub with a title of 1 to ${LIMITS.hub} characters naming the shared aim the three drivers serve and one icon id. Give exactly three drivers in the supplied order, drawn top, lower right, then lower left; each has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically how it strengthens itself and the aim, and one icon id. Equal rings and arrows are schematic: they show mutual dependence, never size, rank, sequence between drivers or measured effect. Never invent numbers or results. Icons: a Tabler icon that fits (such as tabler:target, tabler:user-plus, tabler:heart, tabler:repeat), or the thesvg-color logo for a named product, company or technology, taking its -light variant when it has one. ${presentationInstruction("that names the shared aim")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubFields, required: Object.keys(hubFields) },
    drivers: { type: "array", minItems: LIMITS.drivers, maxItems: LIMITS.drivers, items: { type: "object", additionalProperties: false, properties: driverFields, required: Object.keys(driverFields) } },
  },
  required: ["hub", "drivers"],
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubFields);
  const drivers = requireList(value.drivers, "drivers", { min: LIMITS.drivers, max: LIMITS.drivers }).map((driver, index) => {
    const field = `drivers[${index}]`;
    requireKnownFields(driver, field, driverFields);
    return {
      title: requiredText(driver.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(driver.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(driver.icon, `${field}.icon`),
    };
  });
  requireDistinctText(drivers.map((driver) => driver.title), "Driver titles");
  return {
    ...presentationText(value),
    hub: { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hub }), icon: requiredIcon(value.hub.icon, "hub.icon") },
    drivers,
  };
}

export const options = Object.fromEntries(["typography", "iconShape", "iconPaint", "iconShell", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function render(parameters, { measureText, options }) {
  const layout = layoutBorromeanRings(parameters, measureText, options);
  return {
    body: React.createElement(BorromeanRingsBody, { layout, hub: parameters.hub, icons: parameters.drivers.map((driver) => driver.icon), options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
