import { labelComparisonKey, optionalText, requireAllOrNone, requireList, requireObject, requiredText } from "./parameter-validation.js";

export const SWOT_PARTS = Object.freeze([
  Object.freeze({ key: "strengths", label: "Strengths", icon: "tabler:trending-up" }),
  Object.freeze({ key: "weaknesses", label: "Weaknesses", icon: "tabler:trending-down" }),
  Object.freeze({ key: "opportunities", label: "Opportunities", icon: "tabler:bulb" }),
  Object.freeze({ key: "threats", label: "Threats", icon: "tabler:alert-triangle" }),
]);
export const SWOT_LABEL_MAX = 20;
export const SWOT_POINT_COUNT = Object.freeze({ min: 2, max: 6 });

export function swotSchema({ pointMax, pointCount = SWOT_POINT_COUNT }) {
  const part = {
    type: "object",
    properties: {
      label: { type: "string", minLength: 1, maxLength: SWOT_LABEL_MAX },
      points: { type: "array", minItems: pointCount.min, maxItems: pointCount.max, items: { type: "string", minLength: 1, maxLength: pointMax } },
    },
    required: ["points"],
  };
  return Object.fromEntries(SWOT_PARTS.map(({ key }) => [key, part]));
}

export function validateSwot(value, { pointMax, pointCount = SWOT_POINT_COUNT }) {
  requireObject(value, "parameters");
  const parts = Object.fromEntries(SWOT_PARTS.map(({ key }) => {
    const part = requireObject(value[key], key);
    requireList(part.points, `${key}.points`, { ...pointCount, noun: "points" });
    const label = optionalText(part.label, `${key}.label`, { max: SWOT_LABEL_MAX });
    return [key, { ...(label !== undefined && { label }), points: part.points.map((point, index) => requiredText(point, `${key}.points[${index}]`, { max: pointMax })) }];
  }));
  requireAllOrNone(Object.values(parts), "label", "label must be given for all four SWOT parts or none");
  const labels = Object.values(parts).map(part => part.label).filter(label => label !== undefined).map(labelComparisonKey);
  if (new Set(labels).size !== labels.length) throw new TypeError("SWOT part labels must be distinct");
  return parts;
}
