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
import {
  DivergingSCurveBranchesBody,
  layoutDivergingSCurveBranches,
} from "./flow-diverging-s-curve-branches.jsx";

export const id = "flow-diverging-s-curve-branches";

const LIMITS = Object.freeze({
  groups: 2,
  branches: [6, 10],
  groupTitle: 28,
  groupDescription: 120,
  branchLabel: 24,
});

export const systemInstruction = `Show a symmetrical diverging pathway diagram built around a continuous central S-curve spine that fans out into ${LIMITS.branches[0]}, 8, or ${LIMITS.branches[1]} curved, tapering arrow branches (an even count split equally between left and right fans), with two central summary blocks nestled in the upper and lower bays of the S-bridge. It suits strategic capability maps, omnichannel growth plans, platform-to-outcome models, and multi-stream initiatives.
groups holds exactly ${LIMITS.groups} overarching themes or domains: the first appears in the upper bay above the S-bridge, and the second appears in the lower bay below it. Each group has title (up to ${LIMITS.groupTitle} characters) and description (concise 2–3 sentence summary, up to ${LIMITS.groupDescription} characters).
branches holds an even count of ${LIMITS.branches[0]} to ${LIMITS.branches[1]} diverging pathways (first half fanning left from top to bottom; second half fanning right from top to bottom). Each branch has label (short 1–3 word heading, up to ${LIMITS.branchLabel} characters) and icon (a fitting Tabler icon such as tabler:bulb, tabler:target, tabler:hourglass, tabler:chart-bar, or tabler:rocket). Never invent numbers, metrics, or dates. ${presentationInstruction("that names the diverging pathways or strategic model")}`;

const groupSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.groupTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.groupDescription },
  },
  required: ["title", "description"],
};

const branchSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.branchLabel },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: LIMITS.groups,
      maxItems: LIMITS.groups,
      items: groupSchema,
    },
    branches: {
      type: "array",
      minItems: LIMITS.branches[0],
      maxItems: LIMITS.branches[1],
      items: branchSchema,
    },
  },
  required: ["groups", "branches"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);

  const rawGroups = requireList(value.groups, "groups", {
    min: LIMITS.groups,
    max: LIMITS.groups,
    noun: "central summary groups",
  });
  const groups = rawGroups.map((group, index) => {
    const field = `groups[${index}]`;
    requireObject(group, field);
    requireKnownFields(group, field, groupSchema.properties);
    return {
      title: requiredText(group.title, `${field}.title`, { max: LIMITS.groupTitle }),
      description: requiredText(group.description, `${field}.description`, { max: LIMITS.groupDescription }),
    };
  });
  requireDistinctText(groups.map((g) => g.title), "groups.title");

  const rawBranches = requireList(value.branches, "branches", {
    min: LIMITS.branches[0],
    max: LIMITS.branches[1],
    noun: "diverging branches",
  });
  if (rawBranches.length % 2 !== 0) {
    throw new TypeError("branches must contain an even number of pathways (6, 8, or 10) for left-right symmetry");
  }
  const branches = rawBranches.map((branch, index) => {
    const field = `branches[${index}]`;
    requireObject(branch, field);
    requireKnownFields(branch, field, branchSchema.properties);
    return {
      label: requiredText(branch.label, `${field}.label`, { max: LIMITS.branchLabel }),
      icon: requiredIcon(branch.icon, `${field}.icon`),
    };
  });
  requireDistinctText(branches.map((b) => b.label), "branches.label");

  return {
    ...presentationText(value),
    groups,
    branches,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutDivergingSCurveBranches(parameters, measureText, renderOptions);
  return {
    body: React.createElement(DivergingSCurveBranchesBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
