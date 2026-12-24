import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  TextFitError,
  wrapLines,
  wrapEyebrow,
  measureLines,
  styleGeometry,
  styleText,
  evenCeil,
  roundCoordinate,
  markerExtent,
  boxesOverlap,
  segmentBoxRange,
  useTheme,
  accentTint,
  TYPE_SCALE,
} from "svgdiagram-ai/kit";

// The fixed framework stages, left to right, each owning a share of the schematic time axis.
export const HYPE_STAGES = Object.freeze([
  Object.freeze({ id: "trigger", name: "Innovation trigger", start: 0, end: 0.2 }),
  Object.freeze({ id: "peak", name: "Peak of inflated expectations", start: 0.2, end: 0.36 }),
  Object.freeze({ id: "trough", name: "Trough of disillusionment", start: 0.36, end: 0.54 }),
  Object.freeze({ id: "slope", name: "Slope of enlightenment", start: 0.54, end: 0.76 }),
  Object.freeze({ id: "plateau", name: "Plateau of productivity", start: 0.76, end: 1 }),
]);
// The fixed time-to-plateau scale, nearest first: each keyed by its own marker kind and a language-neutral span in years.
export const PLATEAU_TIMES = Object.freeze([
  Object.freeze({ id: "under-2", span: "<2", kind: "solid" }),
  Object.freeze({ id: "2-5", span: "2–5", kind: "ring" }),
  Object.freeze({ id: "5-10", span: "5–10", kind: "hollow" }),
  Object.freeze({ id: "over-10", span: ">10", kind: "double" }),
]);
const PLATEAU_TIME_LABEL = "Years to plateau";
// The plot at balanced typography (it scales with the entry type), how finely the curve is sampled, and the axis inset
// the curve's flat lead-in runs under before the first stage.
const PLOT = Object.freeze({ width: 840, height: 380, samples: 420, axisInset: 48 });
// The expectation curve in unit coordinates: a baseline, the hype peak, and the logistic climb to the plateau.
const CURVE = Object.freeze({ base: 0.14, peak: 0.66, peakAt: 0.28, rise: 0.085, fall: 0.1, plateau: 0.32, slopeAt: 0.65, slopeWidth: 0.055 });
// Entry markers; label wrapping; the clearance a label keeps from marks, the curve and other labels; and how many
// staggered distances out from the curve a label may take, the further ones joined to their marker by a leader.
const ENTRY = Object.freeze({ size: "md", labelWidth: 124, wordCap: 240, labelGap: 6, levels: 5 });
// How many label arrangements the placement search may try before it reports the stage as too crowded.
const SEARCH = Object.freeze({ budget: 40000 });
// How far a stage divider stops below the curve.
const DIVIDER = Object.freeze({ clearance: 4 });
// The key under the plot: spacing between a marker and its span, and between entries.
const KEY = Object.freeze({ markerGap: 6, entryGap: 18 });

function expectation(u) {
  const width = u < CURVE.peakAt ? CURVE.rise : CURVE.fall;
  return (
    CURVE.base +
    CURVE.peak * Math.exp(-(((u - CURVE.peakAt) / width) ** 2)) +
    CURVE.plateau / (1 + Math.exp(-(u - CURVE.slopeAt) / CURVE.slopeWidth))
  );
}

function curvePoints(left, top, plot) {
  const lead = Math.ceil((PLOT.axisInset / PLOT.width) * PLOT.samples);
  return Array.from({ length: PLOT.samples + lead + 1 }, (_, i) => {
    const u = (i - lead) / PLOT.samples;
    return {
      u,
      x: roundCoordinate(left + u * plot.width),
      y: roundCoordinate(top + (1 - expectation(u)) * plot.height),
    };
  });
}

// Evenly spaced positions along the drawn curve within one stage, by arc length, so entries on steep parts stay apart.
// Each carries the unit normal on the curve's upper side, the direction its label moves away from the curve.
function stagePositions(points, stage, count) {
  const run = points.filter((p) => p.u >= stage.start && p.u <= stage.end);
  const lengths = [0];
  for (let i = 1; i < run.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(run[i].x - run[i - 1].x, run[i].y - run[i - 1].y));
  const total = lengths.at(-1);
  return Array.from({ length: count }, (_, i) => {
    const target = (total * (i + 0.5)) / count;
    const j = Math.max(1, lengths.findIndex((l) => l >= target));
    const t = (target - lengths[j - 1]) / (lengths[j] - lengths[j - 1]);
    const dx = run[j].x - run[j - 1].x,
      dy = run[j].y - run[j - 1].y,
      length = Math.hypot(dx, dy);
    return {
      x: roundCoordinate(run[j - 1].x + dx * t),
      y: roundCoordinate(run[j - 1].y + dy * t),
      normal: { x: dy / length, y: -dx / length },
    };
  });
}

function edgesOf(box) {
  return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
}

function grow({ x, y, width, height }, margin) {
  return { x: x - margin, y: y - margin, width: width + margin * 2, height: height + margin * 2 };
}

function distanceToBox(x, y, box) {
  return Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));
}

function segmentBounds({ first, last }) {
  const x = Math.min(first[0], last[0]),
    y = Math.min(first[1], last[1]);
  return { x, y, width: Math.max(first[0], last[0]) - x, height: Math.max(first[1], last[1]) - y };
}

function boxSides({ x, y, width, height }) {
  const corners = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ];
  return corners.map((first, i) => ({ first, last: corners[(i + 1) % 4] }));
}

function turn([ax, ay], [bx, by], [cx, cy]) {
  return Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
}

// Whether two leaders cross or touch; collinear leaders count as crossing when their bounds meet.
function segmentsCross(a, b) {
  const turns = [turn(a.first, a.last, b.first), turn(a.first, a.last, b.last), turn(b.first, b.last, a.first), turn(b.first, b.last, a.last)];
  if (turns.every((t) => t === 0)) return boxesOverlap(edgesOf(segmentBounds(a)), edgesOf(segmentBounds(b)));
  return turns[0] !== turns[1] && turns[2] !== turns[3];
}

function segmentMeetsBox(segment, box) {
  const [x1, y1] = segment.first,
    [x2, y2] = segment.last;
  if (Math.max(x1, x2) < box.x || Math.min(x1, x2) > box.x + box.width) return false;
  if (Math.max(y1, y2) < box.y || Math.min(y1, y2) > box.y + box.height) return false;
  return segmentBoxRange(segment.first, segment.last, box) !== null;
}

// A label moves away from its marker along the curve's normal, then straight sideways, then straight up or down
// (centered on the marker or starting or ending at it), on either side of the curve, at the first of a few staggered
// distances; beyond the nearest one a leader runs from the marker's edge to the label along that direction.
function labelCandidates(entry, gap) {
  const { x, y, normal, reach, text } = entry;
  const { width, height } = text;
  const stagger = height + gap;
  const shift = width / 2 - reach;
  const placements = [
    { dx: normal.x, dy: normal.y, shift: 0 },
    { dx: -normal.x, dy: -normal.y, shift: 0 },
    { dx: Math.sign(normal.x) || 1, dy: 0, shift: 0 },
    { dx: -(Math.sign(normal.x) || 1), dy: 0, shift: 0 },
    ...[-1, 1].flatMap((dy) => [0, shift, -shift].map((offset) => ({ dx: 0, dy, shift: offset }))),
  ];
  return Array.from({ length: ENTRY.levels }, (_, level) =>
    placements.map(({ dx, dy, shift: offset }) => {
      const ax = Math.abs(dx),
        ay = Math.abs(dy);
      const support = (ax * width + ay * height) / 2;
      const entryDepth = support - Math.min(ax ? width / 2 / ax : Infinity, ay ? height / 2 / ay : Infinity);
      const distance = reach + gap + level * stagger;
      const box = {
        x: roundCoordinate(x + dx * (distance + support) + offset - width / 2),
        y: roundCoordinate(y + dy * (distance + support) - height / 2),
        width,
        height,
      };
      const anchor = dx < -0.5 || offset < 0 ? "end" : dx > 0.5 || offset > 0 ? "start" : "middle";
      const reachEnd = distance + entryDepth - gap / 2;
      const along = (length) => [roundCoordinate(x + dx * length), roundCoordinate(y + dy * length)];
      const leader = level ? { first: along(reach), last: along(reachEnd) } : undefined;
      // The stretch of the leader past the marker's own clearance, which must keep clear of the curve and dividers.
      const span = level ? { first: along(reach + gap), last: along(reachEnd) } : undefined;
      return { box, anchor, leader, span };
    }),
  ).flat();
}

// Places every entry label by a backtracking search over its candidates, so a crowded stage can alternate sides and
// stagger distances instead of failing on the first greedy choice. Each label prefers its nearest candidates. Above the
// curve a label may reach over neighboring stages; below it, a label stays inside its own stage's band. A label without
// a leader sits nearer its own marker than any other, so it never reads as another entry's.
function placeEntryLabels(entries, { bounds, obstacles, gap, curveY }) {
  const marks = entries.map((e) => ({ x: e.x - e.reach, y: e.y - e.reach, width: e.reach * 2, height: e.reach * 2 }));
  const candidates = entries.map((entry) =>
    labelCandidates(entry, gap).filter(({ box, leader, span }) => {
      const padded = grow(box, gap / 2);
      return (
        box.x >= bounds.x &&
        box.y >= bounds.y &&
        box.x + box.width <= bounds.x + bounds.width &&
        box.y + box.height <= bounds.y + bounds.height &&
        (box.y + box.height / 2 < curveY(box.x + box.width / 2) || (box.x >= entry.band.left && box.x + box.width <= entry.band.right)) &&
        !marks.some((mark, k) => boxesOverlap(edgesOf(box), edgesOf(mark), entries[k] === entry ? gap / 2 : gap)) &&
        !obstacles.some((segment) => segmentMeetsBox(segment, padded)) &&
        (leader || entries.every((other) => other === entry || distanceToBox(other.x, other.y, box) > distanceToBox(entry.x, entry.y, box))) &&
        !(leader && marks.some((mark, k) => entries[k] !== entry && segmentMeetsBox(leader, mark))) &&
        !(span && obstacles.some((segment) => segmentMeetsBox(span, grow(segmentBounds(segment), gap / 2))))
      );
    }),
  );
  const compatible = (first, second) =>
    !boxesOverlap(edgesOf(first.box), edgesOf(second.box), gap / 2) &&
    !(first.leader && segmentMeetsBox(first.leader, grow(second.box, 2))) &&
    !(second.leader && segmentMeetsBox(second.leader, grow(first.box, 2))) &&
    !(first.leader && second.leader && segmentsCross(first.leader, second.leader));
  const chosen = [];
  let steps = 0,
    stuck = candidates.findIndex((options) => !options.length);
  // Labels the fewest candidates still fit go first, and every choice must leave each remaining label an option.
  const search = (domains) => {
    if (!domains.size) return true;
    const [index, options] = [...domains].reduce((best, domain) => (domain[1].length < best[1].length ? domain : best));
    for (const option of options) {
      if (++steps > SEARCH.budget) return false;
      const next = new Map();
      for (const [other, list] of domains) {
        if (other === index) continue;
        const kept = list.filter((candidate) => compatible(candidate, option));
        if (!kept.length) {
          stuck = other;
          break;
        }
        next.set(other, kept);
      }
      if (next.size < domains.size - 1) continue;
      chosen[index] = option;
      if (search(next)) return true;
    }
    return false;
  };
  const found = stuck < 0 && search(new Map(candidates.map((options, i) => [i, options])));
  if (!found) {
    const entry = entries[Math.max(stuck, 0)];
    throw new TextFitError(
      `Entry ${entry.entry.label} has no clear label space in the ${entry.stage} stage; use fewer or shorter entries in crowded stages`,
    );
  }
  return entries.map((entry, i) => ({ ...entry, ...chosen[i] }));
}

// A label splits a long word after its hyphens and slashes first, keeping crowded stages narrow; only a word that
// cannot split that way widens its line.
function wrapEntryLabel(label, { style, textScale, measureText }) {
  const wrap = { style, maxWidth: ENTRY.labelWidth * textScale, measureText };
  try {
    return wrapLines(label, wrap);
  } catch (error) {
    if (!(error instanceof TextFitError)) throw error;
    return wrapLines(label, { ...wrap, wordCap: ENTRY.wordCap * textScale });
  }
}

export function layoutHypeCycle({ entries, stageNames, timeToPlateauLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const scale = Math.max(1, textScale);
  const plot = { width: roundCoordinate(PLOT.width * scale), height: roundCoordinate(PLOT.height * scale) };
  const yLabel = wrapEyebrow(localize("Expectations"), { maxWidth: 200, measureText }),
    xLabel = wrapEyebrow(localize("Time"), { maxWidth: 200, measureText });
  const axis = padding * 2,
    left = axis + roundCoordinate(PLOT.axisInset * scale),
    top = padding + yLabel.height + gap,
    right = left + plot.width,
    bottom = top + plot.height;
  const points = curvePoints(left, top, plot);
  const keyed = entries.some((e) => e.timeToPlateau);
  const kindOf = (entry) => (keyed ? PLATEAU_TIMES.find((t) => t.id === entry.timeToPlateau).kind : "ring");
  const stages = HYPE_STAGES.map((stage, i) => {
    const members = entries.filter((entry) => entry.stage === stage.id);
    const x = left + stage.start * plot.width,
      width = (stage.end - stage.start) * plot.width;
    return {
      ...stage,
      x,
      width,
      label: wrapLines(stageNames?.[i] ?? localize(stage.name), {
        style: TYPE_SCALE.smallStrong,
        maxWidth: width - gap,
        wordCap: width,
        measureText,
      }),
      positions: stagePositions(points, stage, members.length).map((p, k) => ({
        ...p,
        entry: members[k],
        stage: stage.id,
        band: { left: x, right: x + width },
      })),
    };
  });
  // Stage dividers run from the curve down to the time axis.
  const dividers = stages.slice(1).map((s) => {
    const y = roundCoordinate(top + (1 - expectation(s.start)) * plot.height);
    return { first: [s.x, y + DIVIDER.clearance], last: [s.x, bottom] };
  });
  const xLabelBox = {
    x: right - xLabel.width - gap,
    y: bottom - xLabel.height - gap / 2,
    width: xLabel.width,
    height: xLabel.height,
  };
  const curveSegments = points.slice(1).map((p, i) => ({ first: [points[i].x, points[i].y], last: [p.x, p.y] }));
  const placed = placeEntryLabels(
    stages.flatMap((s) =>
      s.positions.map((p) => ({
        ...p,
        kind: kindOf(p.entry),
        reach: markerExtent(ENTRY.size, kindOf(p.entry)),
        text: wrapEntryLabel(p.entry.label, { style: style.title, textScale, measureText }),
      })),
    ),
    {
      bounds: { x: axis + ENTRY.labelGap / 2, y: top + ENTRY.labelGap / 2, width: right - axis - ENTRY.labelGap, height: plot.height - ENTRY.labelGap },
      gap: ENTRY.labelGap,
      curveY: (x) => top + (1 - expectation((x - left) / plot.width)) * plot.height,
      obstacles: [...curveSegments, ...dividers, ...boxSides(xLabelBox)],
    },
  );
  const stageTop = bottom + gap;
  const stageHeight = Math.max(...stages.map((s) => s.label.height));
  const footTop = stageTop + stageHeight + gap * 1.5;
  const note = measureLines([localize("Schematic curve")], { style: TYPE_SCALE.small, measureText });
  const reach = Math.max(...PLATEAU_TIMES.map((t) => markerExtent(ENTRY.size, t.kind)));
  const keyTitle = wrapEyebrow(timeToPlateauLabel ?? localize(PLATEAU_TIME_LABEL), { maxWidth: 240, measureText });
  let keyX = axis + keyTitle.width + KEY.entryGap;
  const keyEntries = keyed
    ? PLATEAU_TIMES.map((t) => {
        const text = measureLines([t.span], { style: TYPE_SCALE.small, measureText });
        const entry = { ...t, x: keyX, text };
        keyX += reach * 2 + KEY.markerGap + text.width + KEY.entryGap;
        return entry;
      })
    : [];
  const footHeight = Math.max(note.height, keyed ? Math.max(reach * 2, keyTitle.height) : 0);
  const noteRight = Math.max(right, keyX + gap * 2 + note.width);
  return {
    width: evenCeil(noteRight + padding * 2),
    height: evenCeil(footTop + footHeight + padding),
    axis,
    top,
    right,
    bottom,
    padding,
    points,
    stages,
    dividers,
    placed,
    yLabel,
    xLabel,
    xLabelBox,
    stageTop,
    footTop,
    footHeight,
    note,
    noteRight,
    keyTitle,
    keyEntries,
    reach,
  };
}

export function HypeCycleBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent;
  const line = l.points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
  const area = `${line}L${l.right} ${l.bottom}L${l.points[0].x} ${l.bottom}Z`;
  const footMiddle = l.footTop + l.footHeight / 2;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <Surface x={l.axis} y={l.top} width={l.right - l.axis} height={l.bottom - l.top} radius={0} finish="flat" />
      {l.stages
        .filter((_, i) => i % 2)
        .map((s) => (
          <Surface key={s.id} x={s.x} y={l.top + 1} width={s.width} height={l.bottom - l.top - 1} radius={0} fill={theme.colors.soft} border={false} finish="flat" />
        ))}
      <path d={area} fill={accentTint(accent, theme)} fillOpacity={0.55} />
      {l.dividers.map((d, i) => (
        <Connector key={i} x1={d.first[0]} y1={d.first[1]} x2={d.last[0]} y2={d.last[1]} lineWidth={1} dash="dotted" />
      ))}
      <path d={line} fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <Connector x1={l.axis} y1={l.bottom} x2={l.axis} y2={l.top - 8} head />
      <Connector x1={l.axis} y1={l.bottom} x2={l.right + 8} y2={l.bottom} head />
      <TextLines textLines={l.yLabel} x={l.axis} y={l.padding} textColor={theme.colors.muted} />
      <TextLines textLines={l.xLabel} x={l.xLabelBox.x} y={l.xLabelBox.y} textColor={theme.colors.muted} />
      {l.placed.map((p) => (
        <g key={p.entry.label}>
          {p.leader && (
            <Connector x1={p.leader.first[0]} y1={p.leader.first[1]} x2={p.leader.last[0]} y2={p.leader.last[1]} lineWidth={1} color={theme.colors.muted} />
          )}
          <Marker x={p.x} y={p.y} size={ENTRY.size} kind={p.kind} color={accent} />
          <TextLines
            textLines={p.text}
            x={p.anchor === "start" ? p.box.x : p.anchor === "end" ? p.box.x + p.box.width : p.box.x + p.box.width / 2}
            y={p.box.y}
            anchor={p.anchor}
            textColor={theme.colors.strong}
          />
        </g>
      ))}
      {l.stages.map((s) => (
        <TextLines key={s.id} textLines={s.label} x={s.x + s.width / 2} y={l.stageTop} anchor="middle" />
      ))}
      {l.keyEntries.length > 0 && (
        <g>
          <TextLines textLines={l.keyTitle} x={l.axis} y={footMiddle - l.keyTitle.height / 2} textColor={theme.colors.muted} />
          {l.keyEntries.map((k) => (
            <g key={k.id}>
              <Marker x={k.x + l.reach} y={footMiddle} size={ENTRY.size} kind={k.kind} color={accent} backdrop={theme.colors.soft} />
              <TextLines textLines={k.text} x={k.x + l.reach * 2 + KEY.markerGap} y={footMiddle - k.text.height / 2} />
            </g>
          ))}
        </g>
      )}
      <TextLines textLines={l.note} x={l.noteRight} y={footMiddle - l.note.height / 2} anchor="end" textColor={theme.colors.muted} />
    </g>
  );
}
