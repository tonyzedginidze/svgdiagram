import React from "react";
import {
  englishLabels,
  Axis,
  Connector,
  LEGEND_ITEM_SIZES,
  LINE_WIDTHS,
  LegendItem,
  Marker,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  evenCeil,
  itemColors,
  markerExtent,
  measureLegendItem,
  measureLines,
  measureMatrixAxis,
  placePointLabels,
  roundCoordinate,
  segmentBoxRange,
  styleGeometry,
  styleText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The fixed Kano classes in key order. Each curve gives satisfaction s (-1 dissatisfied to 1 delighted) for an
// implementation u (-1 absent to 1 fully implemented): must-be rises out of the floor toward neutral, attractive leaves
// neutral and climbs out of the top, performance runs corner to corner between them, and indifferent is the neutral line.
// Features of a class sit on its stretches, each a part of the curve from u to u with open space on one side, where its
// labels go: side [x, y] puts them left of (-1), right of (1) or around (0) their marker, and above (-1) or below (1) the
// neutral line. The performance and neutral lines skip the middle, where every curve meets, and share their features
// between two stretches, the extra one going to the stretch of lower rank. The neutral line runs across the whole plot,
// past the other curves' ends.
const stretch = (from, to, side, rank = 0) => Object.freeze({ from, to, side: Object.freeze(side), rank });
export const KANO_KINDS = Object.freeze([
  Object.freeze({
    id: "must-be",
    curve: (u) => -SHAPE.neutral - SHAPE.reach * Math.exp(-SHAPE.bend * u),
    stretches: Object.freeze([stretch(-0.5, 0.4, [1, 1])]),
  }),
  Object.freeze({
    id: "performance",
    curve: (u) => SHAPE.slope * u,
    stretches: Object.freeze([stretch(-0.98, -0.3, [-1, 1], 1), stretch(0.4, 0.98, [1, -1], 0)]),
  }),
  Object.freeze({
    id: "attractive",
    curve: (u) => SHAPE.neutral + SHAPE.reach * Math.exp(SHAPE.bend * u),
    stretches: Object.freeze([stretch(-0.4, 0.5, [-1, -1])]),
  }),
  Object.freeze({
    id: "indifferent",
    curve: () => 0,
    across: true,
    stretches: Object.freeze([stretch(-1.45, -0.55, [0, 1], 0), stretch(0.55, 1.7, [0, -1], 1)]),
  }),
]);
export const KANO_KIND_IDS = Object.freeze(KANO_KINDS.map((kind) => kind.id));
// Curve shape in unit satisfaction: how far the must-be and attractive tails stay from neutral, their scale at the
// vertical axis, how sharply they bend, and the performance line's slope.
const SHAPE = Object.freeze({ neutral: 0.1, reach: 0.1, bend: 4, slope: 0.85 });
// The plot at balanced typography (scaled with the text): its least size, where the curves start and end across it
// (leaving the right side open for the performance labels), how much of each half-height they use, and their sampling.
const PLOT = Object.freeze({ width: 640, height: 480, start: 0.16, end: 0.76, span: 0.94, samples: 240 });
// The curves' stroke, the same as the key's line swatches.
const CURVE = Object.freeze({ lineWidth: LEGEND_ITEM_SIZES.md.lineWidth });
// Feature markers; the gap between a label and its marker, curves and other labels; how much further from every other
// marker a label keeps, so it reads as its own marker's; how much further out than the label gap a label sits on its
// leader, shortest first; and how far short of the label its leader stops.
const FEATURE = Object.freeze({ size: "md", kind: "solid", labelGap: 6, otherMarkerGap: 12, leaders: Object.freeze([8, 22, 36, 50]), leaderGap: 3 });
// Feature labels wrap at maxWidth, widening to wordCap for one long word (both at balanced typography).
// The class key beside the plot: its text width, and the space between entries.
const KEY = Object.freeze({ width: 200, entryGap: 12, style: Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small }) });

// Samples a curve from u to u, clipped where it leaves the plot through its floor or top.
function sampleCurve(kind, project, [from, to]) {
  const limit = 1 / PLOT.span;
  return Array.from({ length: PLOT.samples + 1 }, (_, i) => from + ((to - from) * i) / PLOT.samples)
    .filter((u) => Math.abs(kind.curve(u)) <= limit)
    .map((u) => ({ u, ...project(u, kind.curve(u)) }));
}

// Positions along a curve, left to right: each stretch takes an equal share of the features (the extras by rank), each in
// the middle of an equal share of the stretch's arc length, so steep parts stay apart; each carries its stretch's side.
function curvePositions(points, kind, count) {
  const shares = kind.stretches.map(({ rank }) => Math.floor(count / kind.stretches.length) + (rank < count % kind.stretches.length ? 1 : 0));
  return kind.stretches.flatMap((stretch, s) => {
    const run = points.filter((p) => p.u >= stretch.from && p.u <= stretch.to);
    const segments = run.slice(1).map((p, i) => ({ first: run[i], last: p, length: Math.hypot(p.x - run[i].x, p.y - run[i].y) }));
    const total = segments.reduce((sum, segment) => sum + segment.length, 0);
    return Array.from({ length: shares[s] }, (_, i) => {
      let rest = (total * (i + 0.5)) / shares[s],
        j = 0;
      while (rest > segments[j].length && j < segments.length - 1) rest -= segments[j++].length;
      const { first, last, length } = segments[j],
        t = rest / length;
      return { x: roundCoordinate(first.x + (last.x - first.x) * t), y: roundCoordinate(first.y + (last.y - first.y) * t), side: stretch.side };
    });
  });
}

const segmentsOf = (points) => points.slice(1).map((p, i) => ({ first: [points[i].x, points[i].y], last: [p.x, p.y] }));

function boxEdges({ x, y, width, height }) {
  const corners = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
  return corners.map((first, i) => ({ first, last: corners[(i + 1) % 4] }));
}

// Whether two segments cross or touch: each one's ends lie on opposite sides of the other (or on it).
function segmentsMeet(a, b) {
  for (const axis of [0, 1]) {
    if (Math.max(a.first[axis], a.last[axis]) < Math.min(b.first[axis], b.last[axis]) ||
        Math.max(b.first[axis], b.last[axis]) < Math.min(a.first[axis], a.last[axis])) return false;
  }
  const side = ([px, py], { first: [x1, y1], last: [x2, y2] }) => Math.sign((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1));
  return side(a.first, b) * side(a.last, b) <= 0 && side(b.first, a) * side(b.last, a) <= 0;
}

// Places each feature's label on its stretch's side, on a short leader from its marker: the shortest of FEATURE.leaders
// that keeps the label and its leader clear of the curves, the neutral line, other labels and their leaders, and further
// from every other marker than the label gap, so each label reads as its own marker's. A blocker on the marker itself
// keeps the label off the marker's edge, so every label takes a leader.
function placeFeatureLabels(features, { plot, cy, reach, curves }) {
  const placed = [];
  for (const feature of features) {
    const [sideX, sideY] = feature.side;
    const xFrom = sideX === 1 ? feature.x : plot.left,
      xTo = sideX === -1 ? feature.x : plot.right,
      yFrom = sideY === 1 ? cy : plot.top,
      yTo = sideY === -1 ? cy : plot.bottom;
    const bounds = { x: xFrom, y: yFrom, width: xTo - xFrom, height: yTo - yFrom };
    const others = features.filter((other) => other !== feature).map(({ x, y }) => ({ x, y, reach: reach + FEATURE.otherMarkerGap }));
    // Only lines within a label's furthest reach can meet it or its leader.
    const range = reach + FEATURE.labelGap + FEATURE.leaders.at(-1) + feature.text.width + feature.text.height;
    const near = ({ first, last }) =>
      Math.max(first[0], last[0]) >= feature.x - range &&
      Math.min(first[0], last[0]) <= feature.x + range &&
      Math.max(first[1], last[1]) >= feature.y - range &&
      Math.min(first[1], last[1]) <= feature.y + range;
    const lines = [...curves, ...placed.flatMap((p) => [...boxEdges(p.label), ...(p.leader ? [p.leader] : [])])].filter(near);
    const crosses = (leader) =>
      lines.some((line) => line.owner !== feature.kind && segmentsMeet(leader, line)) ||
      placed.some((p) => segmentBoxRange(leader.first, leader.last, p.label) !== null) ||
      others.some((o) => segmentBoxRange(leader.first, leader.last, { x: o.x - reach, y: o.y - reach, width: reach * 2, height: reach * 2 }) !== null);
    let label;
    for (const leader of FEATURE.leaders) {
      try {
        const blocker = { x: feature.x, y: feature.y, reach: reach + FEATURE.labelGap + 1 };
        [label] = placePointLabels([feature, blocker, ...others], { bounds, reach, gap: FEATURE.labelGap, obstacles: lines, round: true, leader });
      } catch (error) {
        if (!(error instanceof TextFitError)) throw error;
        continue;
      }
      if (!crosses(label.leader)) break;
      label = undefined;
    }
    if (!label) throw new TextFitError(`Feature "${feature.key}" has no clear label space beside its curve; use fewer or shorter features of its kind`);
    placed.push(label);
  }
  // Each leader stops short of its label's text.
  return placed.map((p) => {
    const [x1, y1] = p.leader.first,
      [x2, y2] = p.leader.last,
      length = Math.hypot(x2 - x1, y2 - y1),
      keep = (length - FEATURE.leaderGap) / length;
    return { ...p, leader: { ...p.leader, end: [roundCoordinate(x1 + (x2 - x1) * keep), roundCoordinate(y1 + (y2 - y1) * keep)] } };
  });
}

export function layoutKano({ features, xAxis, yAxis, kinds }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const yMeasured = measureMatrixAxis(yAxis, { minLength: evenCeil(PLOT.height * textScale), measureText }),
    xMeasured = measureMatrixAxis(xAxis, { minLength: evenCeil(PLOT.width * textScale), measureText });
  const left = padding + yMeasured.reach,
    top = padding,
    width = xMeasured.length,
    height = yMeasured.length,
    right = left + width,
    bottom = top + height,
    cy = roundCoordinate(top + height / 2);
  const curveLeft = left + width * PLOT.start,
    curveWidth = width * (PLOT.end - PLOT.start);
  const project = (u, s) => ({
    x: roundCoordinate(curveLeft + ((u + 1) / 2) * curveWidth),
    y: roundCoordinate(cy - s * (height / 2) * PLOT.span),
  });
  const unitAt = (x) => ((x - curveLeft) / curveWidth) * 2 - 1;
  const classes = KANO_KINDS.map((kind) => ({
    ...kind,
    ...kinds.find((k) => k.kind === kind.id),
    points: sampleCurve(kind, project, kind.across ? [unitAt(left), unitAt(right)] : [-1, 1]),
  }));
  const reach = markerExtent(FEATURE.size, FEATURE.kind);
  const markers = classes.flatMap((c) => {
    const members = features.map((feature, index) => ({ feature, index })).filter(({ feature }) => feature.kind === c.id);
    return curvePositions(c.points, c, members.length).map((p, k) => ({
      ...p,
      index: members[k].index,
      kind: c.id,
      key: members[k].feature.label,
      text: measureLines([String(members[k].index + 1)], { style: TYPE_SCALE.smallStrong, measureText }),
    }));
  });
  const neutral = { first: [left, cy], last: [right, cy] };
  const curves = [
    ...classes.filter((c) => c.id !== "indifferent").flatMap((c) => segmentsOf(c.points).map((segment) => ({ ...segment, owner: c.id }))),
    { ...neutral, owner: "indifferent" },
  ];
  // Markers nearest the neutral line, where the curves crowd together, take their label space first.
  const placed = placeFeatureLabels([...markers].sort((a, b) => Math.abs(a.y - cy) - Math.abs(b.y - cy)), {
    plot: { left, top, right, bottom },
    cy,
    reach,
    curves,
  });
  const keyLeft = right + gap * 2;
  let keyY = top;
  const keyEntries = classes.map((c) => {
    const legendItem = measureLegendItem({ label: c.name, description: c.description }, { shape: "line", maxWidth: KEY.width, measureText, style: KEY.style });
    let rowY = keyY + legendItem.height + FEATURE.labelGap;
    const rows = features.flatMap((feature, index) => feature.kind === c.id ? [{
      text: wrapLines(`${index + 1}. ${feature.label}`, { style: TYPE_SCALE.small, maxWidth: KEY.width, wordCap: KEY.width, measureText }),
    }] : []).map((row) => {
      const placed = { ...row, y: rowY };
      rowY += row.text.height + FEATURE.labelGap;
      return placed;
    });
    const entry = { id: c.id, legendItem, y: keyY, rows };
    keyY = rowY + KEY.entryGap;
    return entry;
  });
  const note = measureLines([localize("Schematic curves")], { style: TYPE_SCALE.small, measureText });
  const noteX = keyLeft + keyEntries[0].legendItem.swatch.width + keyEntries[0].legendItem.swatch.gap;
  const keyRight = Math.max(...keyEntries.flatMap((e) => [keyLeft + e.legendItem.width, ...e.rows.map((row) => noteX + row.text.width)]), noteX + note.width);
  const noteY = Math.max(keyY, bottom - note.height);
  return {
    width: evenCeil(keyRight + padding),
    height: evenCeil(Math.max(bottom + xMeasured.reach, noteY + note.height) + padding),
    left,
    top,
    right,
    bottom,
    cy,
    xAxis: xMeasured,
    yAxis: yMeasured,
    classes,
    placed,
    keyLeft,
    keyEntries,
    note,
    noteX,
    noteY,
  };
}

export function KanoBody({ layout: l, options }) {
  const theme = useTheme();
  const curveColors = itemColors(3, {
    colors: "palette",
    accent: theme.colors.accent,
    palette: options.palette || theme.colors.palette,
  });
  const colorOf = (id) => (id === "indifferent" ? theme.colors.muted : curveColors[KANO_KIND_IDS.indexOf(id)]);
  const path = (points) => points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <Surface x={l.left} y={l.top} width={l.right - l.left} height={l.bottom - l.top} radius={0} finish="flat" />
      <Axis axis={l.yAxis} x={l.left} y={l.bottom} side="left" />
      <Axis axis={l.xAxis} x={l.left} y={l.bottom} side="bottom" />
      <Connector x1={l.left} y1={l.cy} x2={l.right} y2={l.cy} color={colorOf("indifferent")} lineWidth={CURVE.lineWidth} />
      {l.classes
        .filter((c) => c.id !== "indifferent")
        .map((c) => (
          <path key={c.id} d={path(c.points)} fill="none" stroke={colorOf(c.id)} strokeWidth={CURVE.lineWidth} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      {l.placed.map((p) => (
        <Connector key={p.index} x1={p.leader.first[0]} y1={p.leader.first[1]} x2={p.leader.end[0]} y2={p.leader.end[1]} color={colorOf(p.kind)} lineWidth={LINE_WIDTHS.light} />
      ))}
      {l.placed.map((p) => (
        <g key={p.index}>
          <Marker x={p.x} y={p.y} size={FEATURE.size} kind={FEATURE.kind} color={colorOf(p.kind)} />
          <TextLines textLines={p.text} x={p.label.x} y={p.label.y} />
        </g>
      ))}
      {l.keyEntries.map((e) => (
        <g key={e.id}>
          <LegendItem legendItem={e.legendItem} x={l.keyLeft} y={e.y} color={colorOf(e.id)} />
          {e.rows.map((row, index) => <TextLines key={index} textLines={row.text} x={l.noteX} y={row.y} />)}
        </g>
      ))}
      <TextLines textLines={l.note} x={l.noteX} y={l.noteY} textColor={theme.colors.muted} />
    </g>
  );
}
