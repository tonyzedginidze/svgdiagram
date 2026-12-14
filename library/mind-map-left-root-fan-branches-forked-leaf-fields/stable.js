import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, mindMapSchema, validMindMap, MIND_MAP_ICON_INSTRUCTION, requireKnownFields, requireList, requireDistinctText, presentationInstruction, presentationText } from "svgdiagram-ai/kit";
import { BranchProngsBody, layoutBranchProngs } from "./mind-map-left-root-fan-branches-forked-leaf-fields.jsx";
export const id = "mind-map-left-root-fan-branches-forked-leaf-fields";
const properties = mindMapSchema({ branches: [3, 3], points: 2 });
properties.branches.items.additionalProperties = false; properties.branches.items.required = ["label", "icon", "points"]; properties.branches.items.properties.points.minItems = 2;
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties }, required: ["topic", "branches"] };
export const systemInstruction = "Show one left-hand topic fanning into exactly three branch fields, each containing its icon, label and two owned leaf prongs. Useful for a research plan, an operating-model outline or a learning curriculum. topic is up to 40 characters, branch labels up to 28 and leaf points up to 36. Preserve branch and point order; the first point occupies the upper prong and the second the lower. Branch labels are distinct, and points within one branch are distinct; repeated points in different branches remain in each. This is a topic hierarchy, not a process, causal model, measured weight or priority ranking. Never infer links from similar wording or invent metrics, dates or findings. " + MIND_MAP_ICON_INSTRUCTION + " " + presentationInstruction("that names the branching topic");
export function validate(value) {
 requireKnownFields(value, "parameters", responseSchema.properties);
 requireList(value.branches, "branches", { min: 3, max: 3 }).forEach((branch, i) => { requireKnownFields(branch, `branches[${i}]`, properties.branches.items.properties); requireList(branch.points, `branches[${i}].points`, { min: 2, max: 2 }); });
 const parameters = validMindMap(value, { branches: [3, 3], points: 2 }); requireDistinctText(parameters.branches.map(({ label }) => label), "Branch labels"); parameters.branches.forEach(({ points }, i) => requireDistinctText(points, `branches[${i}].points`));
 return { ...presentationText(value), ...parameters };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) { const layout = layoutBranchProngs(parameters, measureText, options); return { body: React.createElement(BranchProngsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) }; }
export default { id, systemInstruction, responseSchema, options, validate, render };
