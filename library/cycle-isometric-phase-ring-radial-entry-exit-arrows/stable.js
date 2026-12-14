import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, requireKnownFields, requireList, requiredText, requireChoice, presentationInstruction, presentationText } from "svgdiagram-ai/kit";
import { OpenCycleBody, layoutOpenCycle } from "./cycle-isometric-phase-ring-radial-entry-exit-arrows.jsx";
export const id = "cycle-isometric-phase-ring-radial-entry-exit-arrows";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const fields = { kind: { type: "string", enum: ["entry", "phase", "exit"] }, title: text(24), description: text(40) };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, center: text(24), stages: { type: "array", minItems: 5, maxItems: 5, items: { type: "object", additionalProperties: false, properties: fields, required: Object.keys(fields) } } }, required: ["center", "stages"] };
export const systemInstruction = "Show a recurring three-phase loop with one explicit external entry and one external exit. Useful for reuse of materials, repurposing content or equipment lifecycles. center up to 24 names the loop. stages contains exactly five supplied records: three kind phase records in their recurring order, one kind entry that supplies the first phase, and one kind exit that leaves the second phase while the loop continues to the third. Every record has a title up to 24 and description up to 40. Preserve all roles, repeated captions and phase order; entry and exit records may appear anywhere in the supplied array. The main route is phase one to phase two to phase three to phase one. External arrows are radial to the ring and do not create another phase. All dimensions are schematic, not flow quantities, rates, guaranteed reuse or time. Never invent quantitative data, certainty or environmental claims. " + presentationInstruction("that names the loop and its open boundary");
export function validate(value) {
 requireKnownFields(value, "parameters", responseSchema.properties);
 const stages = requireList(value.stages, "stages", { min: 5, max: 5 }).map((stage, index) => { const field = `stages[${index}]`; requireKnownFields(stage, field, fields); return { kind: requireChoice(stage.kind, `${field}.kind`, ["entry", "phase", "exit"]), title: requiredText(stage.title, `${field}.title`, { max: 24 }), description: requiredText(stage.description, `${field}.description`, { max: 40 }) }; });
 for (const [kind, count] of [["entry", 1], ["phase", 3], ["exit", 1]]) if (stages.filter(stage => stage.kind === kind).length !== count) throw new TypeError("The cycle requires three ordered phases, one entry and one exit");
 return { ...presentationText(value), center: requiredText(value.center, "center", { max: 24 }), stages };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) { const layout = layoutOpenCycle(parameters, measureText, options); return { body: React.createElement(OpenCycleBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) }; }
export default { id, responseSchema, systemInstruction, options, validate, render };
