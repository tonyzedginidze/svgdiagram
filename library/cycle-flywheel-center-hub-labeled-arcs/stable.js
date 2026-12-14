import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FlywheelBody, layoutFlywheel } from "./cycle-flywheel-center-hub-labeled-arcs.jsx";

export const id = "cycle-flywheel-center-hub-labeled-arcs";

const LIMITS = Object.freeze({ minDrivers: 3, maxDrivers: 5, hub: 28, title: 32, description: 80 });

export const systemInstruction = `Show a flywheel: three to five forces that feed each other in a self-reinforcing loop around one central outcome they drive, such as a growth flywheel (lower prices bring more customers, which bring more sellers, which widen selection), a content or community flywheel, a marketplace network effect, or a customer-centric growth loop. Equal arcs show recurrence, not quantitative proportions.
Give the hub title, up to 28 characters: the outcome or center the loop drives, in one to four words (such as Growth, Customer experience, or Community), with one icon id. Give three to five drivers in loop order, each feeding the next clockwise and the last feeding the first. For each give a title up to 32 characters and an optional description up to 80 characters of how it feeds the next driver. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the flywheel")} Never invent numbers.
Icons: use a Tabler icon for the hub (such as tabler:trending-up, tabler:users, tabler:heart, tabler:building-store, tabler:rocket). When the hub is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:amazon, thesvg-color:hubspot, thesvg-color:shopify).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      properties: {
        title: { type: "string", maxLength: LIMITS.hub },
        icon: { type: "string", maxLength: 64 },
      },
      required: ["title", "icon"],
    },
    drivers: {
      type: "array",
      minItems: LIMITS.minDrivers,
      maxItems: LIMITS.maxDrivers,
      items: {
        type: "object",
        properties: {
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
        },
        required: ["title"],
      },
    },
  },
  required: ["hub", "drivers"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validDriver(driver, index) {
  const field = `drivers[${index}]`;
  requireObject(driver, field);
  const description = optionalText(driver.description, `${field}.description`, { max: LIMITS.description });
  return { title: requiredText(driver.title, `${field}.title`, { max: LIMITS.title }), ...(description !== undefined && { description }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireObject(value.hub, "hub");
  requireList(value.drivers, "drivers", { min: LIMITS.minDrivers, max: LIMITS.maxDrivers, noun: "drivers" });
  return {
    ...presentationText(value),
    hub: { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hub }), icon: requiredIcon(value.hub.icon, "hub.icon") },
    drivers: value.drivers.map(validDriver),
  };
}

export function render({ title, subtext, hub, drivers }, { measureText, options }) {
  const layout = layoutFlywheel(hub, drivers, measureText, options);
  return {
    body: React.createElement(FlywheelBody, { hub, drivers, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
