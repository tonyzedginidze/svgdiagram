import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  TIMELINE_STYLE_OPTIONS,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
  validPeriods,
} from "svgdiagram-ai/kit";
import {
  ParallelRailsBody,
  layoutTimelineParallelRails,
} from "./timeline-parallel-rails-period-aligned-milestones.jsx";

export const id = "timeline-parallel-rails-period-aligned-milestones";

export const systemInstruction = `Show a parallel rail timeline: milestone events for two to four parallel tracks (teams, products, historical streams, or initiatives) aligned across three to six shared period columns. Use only supplied scheduling information; do not invent dates or durations.
Preserve supplied periods and their order: short period labels of one kind (such as Q1 2026, H1 2026, 2026, or Phase 1). Never add missing periods or remove empty ones.
Give laneLabel of 1–16 characters naming the lane axis in the request's own terms and language (such as Track, Team, Stream, or Platform), and two to four lanes (tracks); each lane has a name of 1–24 characters.
Give two to twelve total milestone events. Each milestone names its lane (must match one of the lanes exactly), its period (must match one of the periods exactly), a title of 1–32 characters, an independently optional description of 1–64 characters, and an independently optional icon id. At most three milestones share a lane and period. Preserve each supplied milestone and its exact lane and period; never move or merge events to make a crowded slot fit.
Periods represent schematic equal-width time slots, not exact elapsed dates or duration bars. Multiple milestones in the same lane and period stack vertically in their slot. Empty lane-period positions are preserved on the rail line. Period labels have 1–16 characters. Period labels and lane names must be unique. Omit absent optional fields; never supply empty text or null. Take all content from the request. ${presentationInstruction("that names the timeline")}
Icons: use a Tabler icon that fits the milestone event (such as tabler:rocket, tabler:shield-check, tabler:cloud-upload, tabler:code). For named products, platforms, or technologies, use their logo from thesvg-color (taking the -light variant when available).`;

const LIMITS = Object.freeze({
  periods: { min: 3, max: 6 },
  period: 16,
  lanes: { min: 2, max: 4 },
  lane: 24,
  laneLabel: 16,
  milestones: { min: 2, max: 12 },
  title: 32,
  description: 64,
  perCell: 3,
});

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    laneLabel: { type: "string", minLength: 1, maxLength: LIMITS.laneLabel },
    lanes: {
      type: "array",
      minItems: LIMITS.lanes.min,
      maxItems: LIMITS.lanes.max,
      items: { type: "string", minLength: 1, maxLength: LIMITS.lane },
    },
    periods: {
      type: "array",
      minItems: LIMITS.periods.min,
      maxItems: LIMITS.periods.max,
      items: { type: "string", minLength: 1, maxLength: LIMITS.period },
    },
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
      items: {
        type: "object",
        properties: {
          lane: { type: "string", minLength: 1, maxLength: LIMITS.lane },
          period: { type: "string", minLength: 1, maxLength: LIMITS.period },
          title: { type: "string", minLength: 1, maxLength: LIMITS.title },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          icon: { type: "string", minLength: 1, maxLength: 64 },
        },
        required: ["lane", "period", "title"],
      },
    },
  },
  required: ["laneLabel", "lanes", "periods", "milestones"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...TIMELINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function uniqueLabels(labels, field) {
  requireDistinctText(labels, field);
  return labels;
}

function validMilestone(milestone, index, { periods, lanes }) {
  const field = `milestones[${index}]`;
  requireObject(milestone, field);
  const description = optionalText(milestone.description, `${field}.description`, { max: LIMITS.description });
  const icon = milestone.icon !== undefined ? requiredIcon(milestone.icon, `${field}.icon`) : undefined;
  const valid = {
    lane: requiredText(milestone.lane, `${field}.lane`, { max: LIMITS.lane }),
    period: requiredText(milestone.period, `${field}.period`, { max: LIMITS.period }),
    title: requiredText(milestone.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    ...(icon !== undefined && { icon }),
  };
  if (!lanes.includes(valid.lane)) {
    throw new TypeError(`${field}.lane must be one of the lanes (${lanes.join(", ")})`);
  }
  if (!periods.includes(valid.period)) {
    throw new TypeError(`${field}.period must be one of the periods (${periods.join(", ")})`);
  }
  return valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  const periods = validPeriods(value.periods, {
    min: LIMITS.periods.min,
    max: LIMITS.periods.max,
    maxLength: LIMITS.period,
  });
  uniqueLabels(periods, "periods");

  requireList(value.lanes, "lanes", { min: LIMITS.lanes.min, max: LIMITS.lanes.max, noun: "lanes" });
  const lanes = value.lanes.map((lane, i) => requiredText(lane, `lanes[${i}]`, { max: LIMITS.lane }));
  uniqueLabels(lanes, "lanes");

  requireList(value.milestones, "milestones", {
    min: LIMITS.milestones.min,
    max: LIMITS.milestones.max,
    noun: "milestones",
  });
  const milestones = value.milestones.map((m, i) => validMilestone(m, i, { periods, lanes }));

  const cellCounts = lanes.map(() => periods.map(() => 0));
  for (const m of milestones) {
    const row = cellCounts[lanes.indexOf(m.lane)];
    const period = periods.indexOf(m.period);
    row[period] += 1;
    if (row[period] > LIMITS.perCell) {
      throw new TypeError(`Too many milestones in slot ${m.lane} / ${m.period} (max ${LIMITS.perCell})`);
    }
  }


  return {
    ...presentationText(value),
    periods,
    lanes,
    milestones,
    laneLabel: requiredText(value.laneLabel, "laneLabel", { max: LIMITS.laneLabel }),
  };
}

export function render({ title, subtext, periods, lanes, milestones, laneLabel }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTimelineParallelRails({ title, subtext, periods, lanes, milestones, laneLabel }, measureText, options, localize);
  return {
    body: React.createElement(ParallelRailsBody, { lanes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
