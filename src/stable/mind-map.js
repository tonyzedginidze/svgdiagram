import { requireList, requireObject, requiredIcon, requiredText } from "./parameter-validation.js";

// A mind map is a central topic and its branches, each with a label, an icon, and a few short sub-items. Sub-items are
// plain strings, so the schema stays shallow enough for Gemini.
const MIND_MAP_TEXT = Object.freeze({ topic: 40, branch: 28, point: 36 });

export function mindMapSchema({ branches: [min, max], points }) {
  return {
    topic: { type: "string", minLength: 1, maxLength: MIND_MAP_TEXT.topic },
    branches: {
      type: "array",
      minItems: min,
      maxItems: max,
      items: {
        type: "object",
        properties: {
          label: { type: "string", minLength: 1, maxLength: MIND_MAP_TEXT.branch },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          points: { type: "array", maxItems: points, items: { type: "string", minLength: 1, maxLength: MIND_MAP_TEXT.point } },
        },
        required: ["label", "icon"],
      },
    },
  };
}

export const MIND_MAP_ICON_INSTRUCTION = `Give every branch one icon id: a Tabler icon that fits it (such as tabler:target, tabler:users, tabler:chart-line, tabler:bulb, tabler:shield-check, tabler:coin), or, when the branch is a named product, company, or technology, its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:figma, thesvg-color:github-light).`;

function validBranch(branch, index, maxPoints) {
  const field = `branches[${index}]`;
  requireObject(branch, field);
  const points = branch.points === undefined ? [] : branch.points;
  requireList(points, `${field}.points`, { max: maxPoints, noun: "points" });
  return {
    label: requiredText(branch.label, `${field}.label`, { max: MIND_MAP_TEXT.branch }),
    icon: requiredIcon(branch.icon, `${field}.icon`),
    points: points.map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { max: MIND_MAP_TEXT.point })),
  };
}

export function validMindMap(value, { branches: [min, max], points }) {
  requireList(value.branches, "branches", { min, max, noun: "branches" });
  return {
    topic: requiredText(value.topic, "topic", { max: MIND_MAP_TEXT.topic }),
    branches: value.branches.map((branch, index) => validBranch(branch, index, points)),
  };
}
