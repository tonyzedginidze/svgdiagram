import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, mixHex, paletteColor, prismFaceFills, roundCoordinate, spreadLabels,
  styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees so the vise's front faces the reader with its right ends in
// view, seen from elevation degrees above the bench.
const VIEW = Object.freeze({ scale: 30, azimuth: 18, elevation: 26 });
// The largest percentage spans this many grid units from the fixed jaw's face; every width is to that scale.
const SPAN = 8;
// The vise in grid units: base plate, jaw bodies, jaw inserts, the slide under the moving jaw, the squeezed block, the
// screw and its T-handle.
const VISE = Object.freeze({
  base: { left: -3.2, right: 3.6, depth: 3.2, height: 0.35 },
  jaw: { front: 2.85, back: 0.35, top: 3.4, fixedWidth: 2.6, movingWidth: 2.2, movingFoot: 0.95 },
  insert: { width: 0.22, bottom: 2.05 },
  slide: { back: 1.0, front: 2.2, top: 0.95, reach: 2.6 },
  block: { back: 0.5, front: 2.7, top: 3.0 },
  screw: { radius: 0.27, length: 2.4, v: 1.6, z: 2.0, handle: 1.9, handleRadius: 0.11, knob: 0.22, sides: 20 },
});
// Colors: the cast body is slate mixed toward the surface by body, inserts shaded toward the ink, bright steel paler.
const COLOR = Object.freeze({ body: 0.3, insert: 0.45, steel: 0.62, highlight: 0.55 });
const SHADOW = Object.freeze({ contact: 0.12 });
// The rule on the base: its strip depth and tick width, and the period list beside the base: its gap from the base's
// front corner, its drop below it, row and column gaps, and the leaders' clearance from the list.
const RULE = Object.freeze({ strip: 0.32, tickWidth: 2, listGap: 28, listDrop: 14, rowGap: 4, columnGap: 8, leaderGap: 4 });
// Text: wrap widths, the readout's gap above the jaws, side labels' gap and their arrows.
const LABEL = Object.freeze({ width: 150, wordCap: 300, readoutGap: 18, sideGap: 16, arrow: 26, head: 6, lineGap: 2 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const box = (from, to) => boxFaces(project, from, [to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");

// A round bar between two points along one axis: its page silhouette (the union of its end circles and the band
// between them), the visible end cap and a highlight line along its top.
function roundBar(axis, from, to, center, radius) {
  const ring = (at) => Array.from({ length: VISE.screw.sides }, (_, index) => {
    const angle = (index * 2 * Math.PI) / VISE.screw.sides, across = [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
    return project(axis === "u" ? [at, across[0], across[1]] : [across[0], at, across[1]]);
  });
  const start = ring(from), end = ring(to);
  const bands = start.map((point, index) => [point, start[(index + 1) % start.length], end[(index + 1) % end.length], end[index]]);
  const top = (at) => project(axis === "u" ? [at, center[0] - radius * 0.35, center[1] + radius * 0.9] : [center[0] - radius * 0.35, at, center[1] + radius * 0.9]);
  return { outline: unionParts([start, end, ...bands])[0][0], cap: end, highlight: [top(from), top(to)] };
}

function viseParts(width) {
  const { base, jaw, insert, slide, block, screw } = VISE;
  const movingRight = width + jaw.movingWidth, screwEnd = movingRight + screw.length;
  const handle = { from: screw.v - screw.handle, to: screw.v + screw.handle };
  const knob = (v) => roundBar("v", v - screw.knob, v + screw.knob, [screwEnd, screw.z], screw.knob);
  return {
    base: box([base.left, 0, 0], [SPAN + base.right, base.depth, base.height]),
    slide: box([0, slide.back, base.height], [SPAN + slide.reach, slide.front, slide.top]),
    fixed: box([-jaw.fixedWidth, jaw.back, base.height], [0, jaw.front, jaw.top]),
    fixedInsert: box([-insert.width, jaw.back, insert.bottom], [0, jaw.front, jaw.top]),
    block: box([0, block.back, slide.top], [width, block.front, block.top]),
    moving: box([width, jaw.back, jaw.movingFoot], [movingRight, jaw.front, jaw.top]),
    movingInsert: box([width, jaw.back, insert.bottom], [width + insert.width, jaw.front, jaw.top]),
    handleBack: roundBar("v", handle.from, screw.v, [screwEnd, screw.z], screw.handleRadius),
    screw: roundBar("u", movingRight, screwEnd, [screw.v, screw.z], screw.radius),
    handleFront: roundBar("v", screw.v, handle.to, [screwEnd, screw.z], screw.handleRadius),
    knobs: [knob(handle.from), knob(handle.to)],
    contact: contactShadow(project, [[base.left, 0], [SPAN + base.right, 0], [SPAN + base.right, base.depth], [base.left, base.depth]], 0, SHADOW.contact),
    fixedTop: project([-jaw.fixedWidth / 2, (jaw.back + jaw.front) / 2, jaw.top]),
    movingTop: project([width + jaw.movingWidth / 2, (jaw.back + jaw.front) / 2, jaw.top]),
    blockTop: project([width / 2, (block.back + block.front) / 2, jaw.top]),
    fixedSide: project([-jaw.fixedWidth, jaw.front, (base.height + jaw.top) / 2]),
    handleEnd: project([screwEnd, handle.to, screw.z]),
  };
}

const signedPoints = (value, localize) => localize("{0}{1} pts", [value > 0 ? "+" : value < 0 ? "-" : "", localize.decimal(Math.abs(Math.round(value * 10) / 10))]);
const percentText = (value, localize) => localize.decimal(`${Math.round(value * 10) / 10}%`);

export function layoutBenchVise({ periods, leftLabel, rightLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const wrap = (text, textStyle, maxWidth = LABEL.width) => wrapLines(text, { style: textStyle, maxWidth, wordCap: LABEL.wordCap, measureText });
  const scale = SPAN / Math.max(...periods.map((period) => period.value));
  const latest = periods.at(-1), parts = viseParts(latest.value * scale);
  const { base } = VISE, stripBack = base.depth - RULE.strip;
  const strip = [[0, stripBack, base.height], [SPAN, stripBack, base.height], [SPAN, base.depth, base.height], [0, base.depth, base.height]].map(project);
  const ticks = periods.map((period, index) => ({
    latest: index === periods.length - 1,
    from: project([period.value * scale, stripBack, base.height]), to: project([period.value * scale, base.depth, base.height]),
    name: wrap(period.label, TYPE_SCALE.smallStrong), value: wrap(percentText(period.value, localize), TYPE_SCALE.small),
  }));
  const solidPoints = [...Object.values(parts.base).flat(), ...parts.contact, ...Object.values(parts.fixed).flat(), ...Object.values(parts.moving).flat(), ...parts.screw.outline, ...parts.knobs.flatMap((knob) => knob.outline)];
  const solids = extentOf(solidPoints);
  // The history lists periods oldest first beside the base; the oldest jaw stood farthest right, so each leader runs
  // to a row below the leaders of the ticks to its right and none cross.
  const baseCorner = project([SPAN + base.right, base.depth, 0]);
  const listLeft = Math.ceil(baseCorner[0] + RULE.listGap), nameWidth = Math.ceil(Math.max(...ticks.map((tick) => tick.name.width)));
  const rowHeight = Math.max(...ticks.map((tick) => Math.max(tick.name.height, tick.value.height))) + RULE.rowGap;
  ticks.forEach((tick, index) => {
    tick.y = Math.ceil(baseCorner[1] + RULE.listDrop + index * rowHeight);
    tick.x = listLeft;
    tick.valueX = listLeft + nameWidth + RULE.columnGap;
  });
  const labelBottom = ticks.at(-1).y + rowHeight - RULE.rowGap;

  const readout = {
    value: wrap(percentText(latest.value, localize), style.title), name: wrap(latest.label, TYPE_SCALE.small),
    change: wrap(localize("{0} since {1}", [signedPoints(latest.value - periods[0].value, localize), periods[0].label]), TYPE_SCALE.small),
  };
  readout.height = readout.value.height + readout.name.height + readout.change.height + LABEL.lineGap * 2;
  readout.x = parts.blockTop[0];
  readout.y = Math.floor(Math.min(parts.fixedTop[1], parts.movingTop[1]) - LABEL.readoutGap - readout.height);
  const side = (text, anchor, toward) => {
    const lines = wrap(text, TYPE_SCALE.bodyStrong);
    const x = toward > 0 ? anchor[0] - LABEL.sideGap - LABEL.arrow : anchor[0] + LABEL.sideGap + LABEL.arrow;
    return { lines, x, y: roundCoordinate(anchor[1] - lines.height / 2), arrow: { from: x + toward * LABEL.lineGap * 3, to: anchor[0] - toward * LABEL.sideGap / 2, y: anchor[1], toward }, toward };
  };
  const sides = [side(leftLabel, parts.fixedSide, 1), side(rightLabel, parts.handleEnd, -1)];
  const bounds = extentOf([
    ...solidPoints, [readout.x - LABEL.width / 2, readout.y], [readout.x + LABEL.width / 2, readout.y + readout.height],
    ...ticks.flatMap((tick) => [[tick.x, tick.y], [tick.valueX + tick.value.width, labelBottom]]),
    ...sides.flatMap((label) => (label.toward > 0 ? [[label.x - label.lines.width, label.y], [label.x, label.y + label.lines.height]] : [[label.x, label.y], [label.x + label.lines.width, label.y + label.lines.height]])),
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, parts, strip, ticks, readout, sides };
}

function RoundBar({ bar, color }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  return <g>
    <polygon points={pointsOf(bar.outline)} fill={fills.right} />
    <polyline points={pointsOf(bar.highlight)} fill="none" stroke={theme.colors.surface} strokeOpacity={COLOR.highlight} strokeWidth={1.4} strokeLinecap="round" />
    <polygon points={pointsOf(bar.cap)} fill={fills.top} />
  </g>;
}

function Arrow({ arrow, color }) {
  const head = arrow.to - arrow.toward * LABEL.head;
  return <g>
    <line x1={arrow.from} y1={arrow.y} x2={head} y2={arrow.y} stroke={color} strokeWidth={2} strokeLinecap="round" />
    <polygon points={pointsOf([[arrow.to, arrow.y], [head, arrow.y - LABEL.head * 0.75], [head, arrow.y + LABEL.head * 0.75]])} fill={color} />
  </g>;
}

export function BenchViseBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const slate = paletteColor("slate"), body = mixHex(slate, colors.surface, COLOR.body), insert = mixHex(body, colors.strong, COLOR.insert), steel = mixHex(slate, colors.surface, COLOR.steel);
  const { parts, readout } = layout;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <SolidShadow points={parts.contact} kind="contact" />
    <StyleSolid faces={parts.base} color={body} treatment={paint} />
    <polygon points={pointsOf(layout.strip)} fill={colors.surface} />
    {layout.ticks.map((tick, index) => <g key={index}>
      <line x1={tick.from[0]} y1={tick.from[1]} x2={tick.to[0]} y2={tick.to[1]} stroke={tick.latest ? accent : colors.muted} strokeWidth={RULE.tickWidth} />
      <Connector x1={tick.to[0]} y1={tick.to[1] + 2} x2={tick.x - RULE.leaderGap} y2={roundCoordinate(tick.y + tick.name.height / 2)} color={tick.latest ? accent : colors.muted} lineWidth={1} />
      <TextLines textLines={tick.name} x={tick.x} y={tick.y} textColor={tick.latest ? colors.strong : colors.body} />
      <TextLines textLines={tick.value} x={tick.valueX} y={tick.y} textColor={colors.muted} />
    </g>)}
    <StyleSolid faces={parts.slide} color={steel} treatment={paint} />
    <StyleSolid faces={parts.fixed} color={body} treatment={paint} />
    <StyleSolid faces={parts.fixedInsert} color={insert} treatment={paint} />
    <StyleSolid faces={parts.block} color={accent} treatment={paint} />
    <StyleSolid faces={parts.moving} color={body} treatment={paint} />
    <StyleSolid faces={parts.movingInsert} color={insert} treatment={paint} />
    <RoundBar bar={parts.handleBack} color={steel} />
    <RoundBar bar={parts.screw} color={steel} />
    <RoundBar bar={parts.handleFront} color={steel} />
    {parts.knobs.map((knob, index) => <RoundBar key={index} bar={knob} color={insert} />)}
    <TextLines textLines={readout.value} x={readout.x} y={readout.y} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={readout.name} x={readout.x} y={readout.y + readout.value.height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
    <TextLines textLines={readout.change} x={readout.x} y={readout.y + readout.value.height + readout.name.height + LABEL.lineGap * 2} anchor="middle" textColor={colors.muted} />
    <Connector x1={readout.x} y1={readout.y + readout.height + 4} x2={parts.blockTop[0]} y2={parts.blockTop[1] - 4} color={colors.muted} lineWidth={1} />
    {layout.sides.map((label, index) => <g key={index}>
      <Arrow arrow={label.arrow} color={colors.muted} />
      <TextLines textLines={label.lines} x={label.x} y={label.y} anchor={label.toward > 0 ? "end" : "start"} textColor={colors.strong} />
    </g>)}
  </g>;
}
