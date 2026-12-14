import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requiredExactText, requireIndex, requireDistinctText } from "svgdiagram-ai/kit";
import { SharedHistoryBody, layoutSharedHistory } from "./timeline-paired-rails-shared-milestone-bridges.jsx";

export const id = "timeline-paired-rails-shared-milestone-bridges";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const trackProperties = { id: text(16), title: text(22) };
const milestoneProperties = { column: { type: "integer", minimum: 0, maximum: 4 }, title: text(30), tracks: { type: "array", minItems: 1, maxItems: 2, items: text(16), uniqueItems: true } };
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, tracks: { type: "array", minItems: 2, maxItems: 2, items: { type: "object", additionalProperties: false, properties: trackProperties, required: ["id", "title"] } }, periods: { type: "array", minItems: 3, maxItems: 5, items: text(16), uniqueItems: true }, milestones: { type: "array", minItems: 3, maxItems: 8, items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: Object.keys(milestoneProperties) } } }, required: ["tracks", "periods", "milestones"] };
export const systemInstruction = "Compare exactly two histories on parallel period rails, with a spanning bridge only when the same supplied milestone belongs to both histories. Useful for product and company histories, two organizations before and after a partnership, or paired research and delivery histories. Supply two tracks with exact unique ids up to 16 characters and translated titles up to 22. Supply three to five distinct ordered period names up to 16. Supply three to eight milestones in nondecreasing column order, each with a zero-based column into periods, title up to 30 and tracks containing one or both exact track ids. A track may own at most one milestone per period; a shared milestone occupies both slots. Include at least one shared milestone and at least one milestone unique to each history. Preserve every membership and empty period. Period spacing is schematic and does not show exact elapsed time. Never infer shared ownership from similar titles or invent dates, events or causal relationships. " + presentationInstruction("that names the two histories");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const tracks = requireList(value.tracks, "tracks", { min: 2, max: 2 }).map((track, index) => { const field = `tracks[${index}]`; requireKnownFields(track, field, trackProperties); return { id: requiredExactText(track.id, `${field}.id`, { max: 16 }), title: requiredText(track.title, `${field}.title`, { max: 22 }) }; });
  if (tracks[0].id === tracks[1].id) throw new TypeError("History ids must be exactly distinct");
  requireDistinctText(tracks.map(({ title }) => title), "History titles");
  const periods = requireList(value.periods, "periods", { min: 3, max: 5 }).map((period, index) => requiredText(period, `periods[${index}]`, { max: 16 }));
  requireDistinctText(periods, "Periods");
  const occupied = new Set();
  let previous = -1;
  const milestones = requireList(value.milestones, "milestones", { min: 3, max: 8 }).map((milestone, index) => {
    const field = `milestones[${index}]`; requireKnownFields(milestone, field, milestoneProperties);
    const column = requireIndex(milestone.column, `${field}.column`, periods.length);
    if (column < previous) throw new TypeError("Milestones must preserve chronological period order");
    previous = column;
    const members = requireList(milestone.tracks, `${field}.tracks`, { min: 1, max: 2 }).map((id, at) => requiredExactText(id, `${field}.tracks[${at}]`, { max: 16 }));
    if (new Set(members).size !== members.length || members.some((id) => !tracks.some((track) => track.id === id))) throw new TypeError(`${field}.tracks must contain distinct exact supplied history ids`);
    for (const member of members) { const key = JSON.stringify([member, column]); if (occupied.has(key)) throw new TypeError("A history may own only one milestone in each period"); occupied.add(key); }
    return { column, title: requiredText(milestone.title, `${field}.title`, { max: 30 }), tracks: members };
  });
  if (!milestones.some(({ tracks }) => tracks.length === 2) || tracks.some(({ id }) => !milestones.some((event) => event.tracks.length === 1 && event.tracks[0] === id))) throw new TypeError("Show a shared milestone and an independent milestone for each history");
  return { ...presentationText(value), tracks, periods, milestones };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutSharedHistory(parameters, measureText, options);
  return { body: React.createElement(SharedHistoryBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
