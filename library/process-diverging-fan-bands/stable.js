import React from "react";
import {
  DESIGN_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, presentationInstruction,
  presentationText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { DivergingFanBandsBody, layoutDivergingFanBands } from "./process-diverging-fan-bands.jsx";

export const id = "process-diverging-fan-bands";

const BRANCH_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 26 },
  description: { type: "string", minLength: 1, maxLength: 74 },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show four to six parallel output tracks flaring out from a single bundled input stream through a two-tone concentric radial fan sector with an icon in each wedge.
Give branches four to six ordered entries from top to bottom, each with a concise title (1 to 26 characters), a short description (1 to 74 characters), and an icon. ${NODE_ICON_INSTRUCTION}
Never invent numbers, dates, or metrics. ${presentationInstruction("that names the fan-out")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    branches: {
      type: "array",
      minItems: 4,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: BRANCH_FIELDS,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["branches"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  accent: { type: "color", label: "Accent", optional: true },
};

function validBranch(branch, index) {
  const field = `branches[${index}]`;
  requireKnownFields(branch, field, BRANCH_FIELDS);
  return {
    title: requiredText(branch.title, `${field}.title`, { max: 26 }),
    description: requiredText(branch.description, `${field}.description`, { max: 74 }),
    icon: requiredIcon(branch.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const branches = requireList(value.branches, "branches", { min: 4, max: 6, noun: "branches" }).map(validBranch);
  return { ...presentationText(value), branches };
}

export function render({ title, subtext, branches }, { measureText, options: renderOptions }) {
  const layout = layoutDivergingFanBands(branches, measureText, renderOptions);
  return {
    body: React.createElement(DivergingFanBandsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
