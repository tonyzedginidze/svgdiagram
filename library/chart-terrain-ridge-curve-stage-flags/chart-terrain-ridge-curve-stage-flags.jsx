import React from "react";
import {
  englishLabels,
  Connector, Marker, SOLID_FACE_RADIUS, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, measureLines, mixHex, monotoneTangents,
  prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wordFitWidth, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Each px of depth recedes shear px right and squash px up; a rise steeper than squash / shear turns its slope away.
const VIEW = Object.freeze({ shear: 0.34, squash: 0.42 });
// The 0–100 scales span width px of experience and height px of confidence; the terrain is depth deep, sampled every
// step px, its colors mixed tint of the way toward the card surface so the plinth below reads as the deeper base.
const TERRAIN = Object.freeze({ width: 600, height: 200, depth: 92, step: 3, tint: 0.5 });
// The plinth holds each phase's title with pad above and below and inset at each side.
const PLINTH = Object.freeze({ pad: 6, inset: 8 });
// Confidence and experience ticks; tick labels sit gap px from the plot, the axis row labelGap below the ticks.
const AXIS = Object.freeze({ ticks: [0, 25, 50, 75, 100], gap: 10, labelGap: 6, eyebrow: 120, eyebrowGap: 6, rowGap: 16 });
// The pennant is width by height, lift px above the marker; poles rise to a shelf rise px below the label row and
// clear px above the highest pennant.
const FLAG = Object.freeze({ marker: "sm", width: 18, height: 12, lift: 10, rise: 18, clear: 8 });
// Stage labels are width wide, gap apart, a title then its description titleGap below, stemGap above their stem.
const LABEL = Object.freeze({ width: 132, gap: 14, titleGap: 2, stemGap: 6 });

const NOTE = "Curve interpolated between the supplied stages";

const project = (origin, [u, v, z]) => [roundCoordinate(origin.x + u + v * VIEW.shear), roundCoordinate(origin.y - z - v * VIEW.squash)];
const up = (value) => (value / 100) * TERRAIN.height;

// The cubic Hermite curve through the stages with monotone tangents, so it never overshoots a supplied confidence.
function confidenceAt(stages, tangents, x) {
  const index = Math.min(stages.length - 2, Math.max(0, stages.findIndex((stage, at) => at < stages.length - 1 && x <= stages[at + 1].x)));
  const a = stages[index], b = stages[index + 1], span = b.x - a.x, t = (x - a.x) / span;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a.y + (t3 - 2 * t2 + t) * span * tangents[index] + (-2 * t3 + 3 * t2) * b.y + (t3 - t2) * span * tangents[index + 1];
}

// Sample experiences from the first stage to the last: every step px, every stage and every phase boundary inside.
function sampleExperiences(stages, phases, across) {
  const first = stages[0].x, last = stages.at(-1).x;
  const count = Math.max(1, Math.ceil(across(last - first) / TERRAIN.step));
  const values = [
    ...Array.from({ length: count + 1 }, (_, index) => first + ((last - first) * index) / count),
    ...stages.map((stage) => stage.x),
    ...phases.map((phase) => phase.end).filter((end) => end > first && end < last),
  ];
  return [...new Set(values)].sort((a, b) => a - b).filter((value, index, sorted) => !index || value - sorted[index - 1] > 1e-9);
}

const phaseOf = (phases, x) => phases.findIndex((phase) => x <= phase.end);

export function layoutTerrainRidge({ stages, phases, xAxis, yAxis }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const depthX = TERRAIN.depth * VIEW.shear, depthY = TERRAIN.depth * VIEW.squash;

  const plotWidth = Math.max(TERRAIN.width, ...phases.map((phase, index) => {
    const span = (phase.end - (index ? phases[index - 1].end : 0)) / 100;
    const wordWidth = wordFitWidth(phase.title, TYPE_SCALE.smallStrong, { maxWidth: 1, wordCap: Infinity, measureText });
    return Math.ceil((wordWidth + PLINTH.inset * 2) / span);
  }));
  const across = (value) => (value / 100) * plotWidth;
  const texts = stages.map((stage) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    return { title, description, width: Math.max(LABEL.width, title.width, description.width), height: title.height + LABEL.titleGap + description.height };
  });
  const bands = phases.map((phase, index) => {
    const start = index ? phases[index - 1].end : 0;
    const text = wrapLines(phase.title, { style: TYPE_SCALE.smallStrong, maxWidth: across(phase.end - start) - PLINTH.inset * 2, measureText });
    return { index, start, end: phase.end, text };
  });
  const thickness = evenCeil(Math.max(...bands.map((band) => band.text.height)) + PLINTH.pad * 2);

  const tickTexts = AXIS.ticks.map((tick) => measureLines([String(tick)], { style: TYPE_SCALE.small, measureText }));
  const yLabel = wrapEyebrow(yAxis.label, { maxWidth: AXIS.eyebrow, wordCap: Infinity, measureText });
  const xLabel = wrapEyebrow(xAxis.label, { maxWidth: plotWidth / 2, wordCap: Infinity, measureText });
  const note = measureLines([localize(NOTE)], { style: TYPE_SCALE.small, measureText });
  const leftWidth = Math.ceil(Math.max(yLabel.width, ...tickTexts.map((text) => text.width)));

  const originX = padding + leftWidth + AXIS.gap;
  const lefts = spreadLabels(stages.map((stage, index) => ({ center: originX + across(stage.x), height: texts[index].width })), { top: padding, gap: LABEL.gap });
  const rowHeight = Math.max(...texts.map((text) => text.height));
  const rowBottom = padding + rowHeight, shelf = rowBottom + LABEL.stemGap + FLAG.rise;
  const markerReach = markerExtent(FLAG.marker);
  const above = Math.max(depthY, markerReach + FLAG.lift + FLAG.height, yLabel.height + AXIS.eyebrowGap) + FLAG.clear;
  const origin = { x: originX, y: roundCoordinate(shelf + above + TERRAIN.height) };
  const at = (point) => project(origin, point);

  const tangents = monotoneTangents(stages.map((stage) => stage.x), stages.map((stage) => stage.y));
  const profile = sampleExperiences(stages, phases, across).map((x) => ({ x, u: across(x), z: up(confidenceAt(stages, tangents, x)) }));
  const facingLimit = VIEW.squash / VIEW.shear;
  // Top strips left to right: a nearer rise only ever covers what lies to its left, so later strips paint over earlier.
  const strips = profile.slice(0, -1).flatMap((point, index) => {
    const next = profile[index + 1], slope = (next.z - point.z) / (next.u - point.u);
    if (slope >= facingLimit) return [];
    return [{
      phase: phaseOf(phases, (point.x + next.x) / 2), slope,
      points: [at([point.u, 0, point.z]), at([next.u, 0, next.z]), at([next.u, TERRAIN.depth, next.z]), at([point.u, TERRAIN.depth, point.z])],
    }];
  });
  const fronts = bands.flatMap((band) => {
    const run = profile.filter((point) => point.x >= band.start && point.x <= band.end);
    if (run.length < 2) return [];
    return [{ phase: band.index, points: [...run.map((point) => at([point.u, 0, point.z])), at([run.at(-1).u, 0, 0]), at([run[0].u, 0, 0])] }];
  });
  const last = profile.at(-1);
  const endCap = { phase: phaseOf(phases, last.x), points: [at([last.u, 0, last.z]), at([last.u, TERRAIN.depth, last.z]), at([last.u, TERRAIN.depth, 0]), at([last.u, 0, 0])] };
  const rim = profile.map((point) => at([point.u, 0, point.z]));

  const plinth = bands.map((band) => {
    const u0 = across(band.start), u1 = across(band.end), isLast = band.index === bands.length - 1;
    const front = [at([u0, 0, 0]), at([u1, 0, 0]), at([u1, 0, -thickness]), at([u0, 0, -thickness])];
    const side = [at([u1, 0, 0]), at([u1, TERRAIN.depth, 0]), at([u1, TERRAIN.depth, -thickness]), at([u1, 0, -thickness])];
    const [centerX] = at([(u0 + u1) / 2, 0, 0]);
    return {
      ...band,
      faces: { top: [at([u0, 0, 0]), at([u1, 0, 0]), at([u1, TERRAIN.depth, 0]), at([u0, TERRAIN.depth, 0])], sides: [{ facing: "left", points: front }, ...(isLast ? [{ facing: "right", points: side }] : [])] },
      textX: centerX, textY: roundCoordinate(origin.y + (thickness - band.text.height) / 2),
    };
  });

  const flags = stages.map((stage, index) => {
    const [x, y] = at([across(stage.x), 0, up(stage.y)]);
    const text = texts[index], center = roundCoordinate(lefts[index] + text.width / 2);
    const pennantBottom = y - markerReach - FLAG.lift;
    return {
      index, phase: phaseOf(phases, stage.x), x, y, text, center,
      titleY: roundCoordinate(rowBottom - text.height),
      pole: { top: shelf, bottom: roundCoordinate(y - markerReach) },
      stem: { from: [x, shelf], to: [center, rowBottom + LABEL.stemGap] },
      pennant: [[x, roundCoordinate(pennantBottom - FLAG.height)], [roundCoordinate(x + FLAG.width), roundCoordinate(pennantBottom - FLAG.height / 2)], [x, roundCoordinate(pennantBottom)]],
    };
  });

  const plotRight = origin.x + plotWidth;
  const grid = AXIS.ticks.map((tick, index) => ({ tick, text: tickTexts[index], y: roundCoordinate(origin.y - up(tick)) }));
  const tickRowY = origin.y + thickness + AXIS.labelGap;
  const xTicks = AXIS.ticks.map((tick, index) => ({ tick, text: tickTexts[index], x: roundCoordinate(origin.x + across(tick)) }));
  const axisRowY = roundCoordinate(tickRowY + Math.max(...tickTexts.map((text) => text.height)) + AXIS.labelGap);
  const noteFits = note.width + AXIS.rowGap + xLabel.width <= plotWidth;
  const noteY = noteFits ? axisRowY : roundCoordinate(axisRowY + xLabel.height + AXIS.labelGap);
  const right = Math.max(plotRight + depthX, ...lefts.map((left, index) => left + texts[index].width));
  return {
    width: evenCeil(right + padding),
    height: evenCeil(Math.max(axisRowY + xLabel.height, noteY + note.height) + padding),
    strips, fronts, endCap, rim, plinth, flags, grid, xTicks,
    gridLeft: roundCoordinate(origin.x - AXIS.gap / 2), gridRight: plotRight, tickX: origin.x - AXIS.gap, tickRowY,
    yLabel: { text: yLabel, x: origin.x - AXIS.gap, y: roundCoordinate(origin.y - TERRAIN.height - AXIS.eyebrowGap - yLabel.height) },
    xLabel: { text: xLabel, x: plotRight, y: axisRowY },
    note: { text: note, x: origin.x, y: noteY },
  };
}

export function TerrainRidgeBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.plinth.length, { palette: options.palette || theme.colors.palette, theme });
  const ground = tones.map((tone) => prismFaceFills(mixHex(tone, theme.colors.surface, TERRAIN.tint), theme));
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  // A level stretch takes the lit top; a slope shades toward the upright face it turns to, by how steeply it tilts.
  const stripFill = (strip) => {
    const fills = ground[strip.phase];
    return mixHex(fills.top, strip.slope > 0 ? fills.left : fills.right, Math.abs(strip.slope) / Math.hypot(1, strip.slope));
  };
  return <g>
    {layout.grid.map((line) => <g key={line.tick}>
      {line.tick > 0 && <Connector x1={layout.gridLeft} y1={line.y} x2={layout.gridRight} y2={line.y} lineWidth={1} dash="dashed" />}
      <TextLines textLines={line.text} x={layout.tickX} y={line.y - line.text.height / 2} anchor="end" textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.yLabel.text} x={layout.yLabel.x} y={layout.yLabel.y} anchor="end" textColor={theme.colors.strong} />
    {layout.plinth.map((band) => <StyleSolid key={band.index} faces={band.faces} color={tones[band.index]} treatment={treatment}
      labels={{ left: <TextLines textLines={band.text} x={band.textX} y={band.textY} anchor="middle" /> }} />)}
    {layout.strips.map((strip, index) => {
      const fill = stripFill(strip);
      return <polygon key={index} points={strip.points.map((point) => point.join(",")).join(" ")} fill={fill} stroke={fill} strokeWidth={1.5} strokeLinejoin="round" />;
    })}
    {layout.fronts.map((front) => <StyleShape key={front.phase} points={front.points} color={ground[front.phase].left} treatment={treatment} radius={0} light="upright" />)}
    <StyleShape points={layout.endCap.points} color={ground[layout.endCap.phase].right} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
    {theme.mode !== "dark" && <polyline points={layout.rim.map((point) => point.join(",")).join(" ")} fill="none" stroke={theme.colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinejoin="round" strokeLinecap="round" />}
    {layout.xTicks.map((tick) => <TextLines key={tick.tick} textLines={tick.text} x={tick.x} y={layout.tickRowY} anchor="middle" textColor={theme.colors.muted} />)}
    <TextLines textLines={layout.xLabel.text} x={layout.xLabel.x} y={layout.xLabel.y} anchor="end" textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
    {layout.flags.map((flag) => {
      const tone = tones[flag.phase];
      return <g key={flag.index}>
        <Connector x1={flag.stem.from[0]} y1={flag.stem.from[1]} x2={flag.stem.to[0]} y2={flag.stem.to[1]} lineWidth={1} color={theme.colors.muted} />
        <Connector x1={flag.x} y1={flag.pole.top} x2={flag.x} y2={flag.pole.bottom} lineWidth={1.5} color={theme.colors.muted} />
        <StyleShape points={flag.pennant} color={tone} treatment={treatment} radius={1} />
        <Marker x={flag.x} y={flag.y} size={FLAG.marker} color={tone} />
        <TextLines textLines={flag.text.title} x={flag.center} y={flag.titleY} anchor="middle" textColor={accentShade(tone, theme)} />
        <TextLines textLines={flag.text.description} x={flag.center} y={flag.titleY + flag.text.title.height + LABEL.titleGap} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
