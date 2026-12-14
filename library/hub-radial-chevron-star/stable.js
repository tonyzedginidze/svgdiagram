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
import { RadialChevronStarBody, layoutRadialChevronStar } from "./hub-radial-chevron-star.jsx";

export const id = "hub-radial-chevron-star";

const LIMITS = Object.freeze({
  satellites: [6, 8],
  title: 22,
  description: 72,
});

export const systemInstruction = `Show a multi-pillar framework or capability compass of ${LIMITS.satellites[0]}–${LIMITS.satellites[1]} equal-weight dimensions as faceted inward-pointing radial star-chevrons converging around a central hub icon, flanked by balanced left and right numbered detail cards. It suits operational excellence pillars, capability models, governance principles, and balanced strategic frameworks. hub holds the central icon (a Tabler icon such as tabler:compass, tabler:target-arrow, or tabler:hexagon). satellites holds ${LIMITS.satellites[0]}–${LIMITS.satellites[1]} dimensions ordered clockwise starting from top-right, each with title (up to ${LIMITS.title} characters), description (concise explanation on the paired side card, up to ${LIMITS.description} characters), and icon (a Tabler icon cradled in the chevron's outer V-notch, such as tabler:bulb, tabler:clock-hour-4, tabler:activity, tabler:settings, tabler:chart-bar, tabler:target-arrow, tabler:briefcase, or tabler:users-group). Step numbers (01, 02, ...) derive automatically; do not prefix titles with numbers. Never invent numbers or percentages not in the request. ${presentationInstruction("that names the framework or compass")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    icon: textSchema(48),
  },
  required: ["icon"],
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
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };

  requireList(v.satellites, "satellites", { min: LIMITS.satellites[0], max: LIMITS.satellites[1], noun: "radial chevrons" });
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
  const layout = layoutRadialChevronStar(parameters, measureText, renderOptions);
  return {
    body: React.createElement(RadialChevronStarBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
