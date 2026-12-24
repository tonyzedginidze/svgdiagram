import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredExactText, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { ConvergingTracksBody, layoutConvergingTracks } from "./process-parallel-track-ribbons-shared-convergence.jsx";

export const id = "process-parallel-track-ribbons-shared-convergence";
const text = max => ({ type: "string", minLength: 1, maxLength: max });
const trackProperties = { id: text(20), title: text(28), icon: text(64) };
const stepProperties = { id: text(20), group: text(20), title: text(36), description: text(60) };
const subjectProperties = { id: text(20), title: text(36), description: text(80), icon: text(64) };
const edgeProperties = { from: text(20), to: text(20), label: text(32) };
const records = (properties, min, max) => ({ type: "array", minItems: min, maxItems: max, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, tracks: records(trackProperties, 2, 2), steps: records(stepProperties, 4, 6), subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: Object.keys(subjectProperties) }, edges: records(edgeProperties, 2, 2) },
  required: ["tracks", "steps", "subject", "edges"],
};
export const systemInstruction = `Show two parallel tracks of ordered steps converging on one shared milestone, review, decision or deliverable that needs a contribution from each. Suits product and marketing before a launch, research and engineering before a release, two teams before a merger, content and logistics before an event, and legal and finance before a contract. Give exactly two tracks in supplied order, each with a unique exact id of 1 to 20 characters, title of 1 to 28 characters and supported icon. Give 4 to 6 steps as a flat array in supplied order within each track, exactly 2 to 3 per track. Each has a unique exact id of 1 to 20 characters, group exactly referencing its track id, title of 1 to 36 characters and description of 1 to 60 characters. Give subject with its own distinct exact id of 1 to 20 characters, title of 1 to 36 characters naming the shared point both tracks converge on, description of 1 to 80 characters, and supported icon. Give exactly two edges in track order, each from the last step of that track to subject.id, with label of 1 to 32 characters naming the required contribution. Preserve exact track assignments and order. The drawing represents proposed sequence and shared prerequisites, never simultaneous timing, readiness, completion or an approval outcome. Use supplied facts and specific informative descriptions; never invent dates, durations, quantities or commitments. When the request is a made-up example, say so briefly in the subtext; never label the request's own plan as illustrative. ${presentationInstruction("that names the converging tracks")} Use fitting Tabler icons such as tabler:speakerphone, tabler:code, tabler:headset and tabler:flag, and thesvg-color logos for named companies or products, using their -light variants when available.`;
export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };
function validateRecord(value, field, properties) {
  requireObject(value, field);
  requireKnownFields(value, field, properties);
  return Object.fromEntries(Object.entries(properties).map(([name, schema]) => [name, name === "icon" ? requiredIcon(value[name], `${field}.${name}`) : ["id", "group", "from", "to"].includes(name) ? requiredExactText(value[name], `${field}.${name}`, { max: schema.maxLength }) : requiredText(value[name], `${field}.${name}`, { max: schema.maxLength })]));
}
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.tracks, "tracks", { min: 2, max: 2, noun: "tracks" });
  requireList(value.steps, "steps", { min: 4, max: 6, noun: "steps" });
  requireList(value.edges, "edges", { min: 2, max: 2, noun: "contributions" });
  const tracks = value.tracks.map((track, i) => validateRecord(track, `tracks[${i}]`, trackProperties));
  const steps = value.steps.map((step, i) => validateRecord(step, `steps[${i}]`, stepProperties));
  const subject = validateRecord(value.subject, "subject", subjectProperties);
  const edges = value.edges.map((edge, i) => validateRecord(edge, `edges[${i}]`, edgeProperties));
  const ids = [...tracks, ...steps, subject].map(record => record.id);
  if (new Set(ids).size !== ids.length) throw new TypeError("All track, step and subject ids must be distinct");
  for (const step of steps) if (!tracks.some(track => track.id === step.group)) throw new TypeError(`Unknown track reference: ${step.group}`);
  tracks.forEach((track, i) => {
    const sequence = steps.filter(step => step.group === track.id);
    if (sequence.length < 2 || sequence.length > 3) throw new TypeError("Each track requires 2 to 3 ordered steps");
    if (edges[i].from !== sequence.at(-1).id || edges[i].to !== subject.id) throw new TypeError("Each contribution must connect its track's exact last step to the shared subject in track order");
  });
  return { ...presentationText(value), tracks, steps, subject, edges };
}
export function render({ title, subtext, tracks, steps, subject, edges }, { measureText, options = {}, label: localize = englishLabels }) {
  const layout = layoutConvergingTracks(tracks, steps, subject, edges, measureText, options, localize);
  return { body: React.createElement(ConvergingTracksBody, { layout, tracks, subject, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
