import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, STATUS_TONE_IDS, optionalText, optionalTimeLabel, presentationInstruction, presentationText, requireChoice, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { HORIZON_IDS, NowNextLaterBody, layoutNowNextLater } from "./roadmap-now-next-later-card-columns.jsx";

export const id = "roadmap-now-next-later-card-columns";

export const systemInstruction = `Show a Now / Next / Later roadmap: product or team work sorted into what is happening now, what comes next, and what is planned later, such as a product roadmap, a platform plan, or a team's priorities.
Give three to fifteen items, one to five per horizon and at least one in each of now, next, and later. Preserve each supplied horizon and the item order within it. Do not invent scheduling or assign unplaced work to a horizon. For each give its horizon, a title of 1 to 36 characters, and an optional description of 1 to 72 characters. Give an item a status (a label of 1 to 16 characters such as In progress, Blocked, In design, or Shipped) with a tone only when the request says how that item stands: positive (in progress, on track, shipped), warning (at risk, in review), negative (blocked), or neutral (not started, exploring). Add notes with a readable time label of 1 to 20 characters for all three horizons (such as This quarter, Q3 2026, or 2027) only when the request gives them; never invent dates, time ranges, counts, or deadlines. Make every description specific and informative. ${presentationInstruction("that names the roadmap")}`;

const LIMITS = Object.freeze({ items: { min: 3, max: 15 }, perHorizon: { min: 1, max: 5 }, title: 36, description: 72, status: 16, note: 20 });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    notes: {
      type: "object",
      properties: {
        now: { type: "string", minLength: 1, maxLength: LIMITS.note },
        next: { type: "string", minLength: 1, maxLength: LIMITS.note },
        later: { type: "string", minLength: 1, maxLength: LIMITS.note },
      },
      required: HORIZON_IDS,
    },
    items: {
      type: "array",
      minItems: LIMITS.items.min,
      maxItems: LIMITS.items.max,
      items: {
        type: "object",
        properties: {
          horizon: { type: "string", enum: HORIZON_IDS },
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          status: { type: "string", minLength: 1, maxLength: LIMITS.status },
          tone: { type: "string", enum: STATUS_TONE_IDS },
        },
        required: ["horizon", "title"],
      },
    },
  },
  required: ["items"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNotes(notes) {
  if (notes === undefined) return undefined;
  requireObject(notes, "notes");
  return Object.fromEntries(HORIZON_IDS.map((horizon) => [horizon, optionalTimeLabel(requiredText(notes[horizon], `notes.${horizon}`, { max: LIMITS.note }), `notes.${horizon}`, { max: LIMITS.note })]));
}

function validItem(item, index) {
  const field = `items[${index}]`;
  requireObject(item, field);
  requireChoice(item.horizon, `${field}.horizon`, HORIZON_IDS);
  const description = optionalText(item.description, `${field}.description`, { max: LIMITS.description });
  const status = optionalText(item.status, `${field}.status`, { max: LIMITS.status });
  if ((status === undefined) !== (item.tone === undefined)) throw new TypeError(`${field} needs status and tone together`);
  if (status !== undefined && !STATUS_TONE_IDS.includes(item.tone)) throw new TypeError(`${field}.tone must be one of ${STATUS_TONE_IDS.join(", ")} when a status is given`);
  return {
    horizon: item.horizon,
    title: requiredText(item.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    ...(status !== undefined && { status, tone: item.tone }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.items, "items", { ...LIMITS.items, noun: "items" });
  const items = value.items.map(validItem);
  for (const horizon of HORIZON_IDS) {
    requireList(items.filter((item) => item.horizon === horizon), `items in ${horizon}`, { ...LIMITS.perHorizon, noun: "items" });
  }
  const notes = validNotes(value.notes);
  return { ...presentationText(value), ...(notes !== undefined && { notes }), items };
}

export function render({ title, subtext, notes, items }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutNowNextLater({ items, notes }, measureText, options, localize);
  return {
    body: React.createElement(NowNextLaterBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
