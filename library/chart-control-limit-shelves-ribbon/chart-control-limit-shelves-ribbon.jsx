import React from "react";
import {
  englishLabels,
  Bracket, Connector, Marker, Pill, STATUS_TONES, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, intersectParts, markerExtent,
  measureBracket, measureLines, measurePill, mixHex, roundCoordinate, styleGeometry, sumAmounts, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// A cabinet view: the front plane is drawn true to scale, so values read off its face, and each unit of depth behind it
// shifts the page dx right and dy up.
const VIEW = Object.freeze({ dx: 0.5, dy: 0.3 });
// Depth in view units: the whole scene from the back wall's rear to the front plane, the ribbon's depth behind the front
// plane, and the back wall's thickness. The shelves run from the wall's face to the front plane.
const DEPTH = Object.freeze({ total: 84, ribbon: 26, wall: 8 });
// The value scale's height on the front plane.
const PLOT = Object.freeze({ height: 250 });
// The ribbon's front face, its full height centered on each sample's value.
const RIBBON = Object.freeze({ thickness: 10 });
// Each shelf's thickness under its datum (its top face is the derived line), and the glass's opacity.
const SHELF = Object.freeze({ thickness: 3, opacity: 0.5 });
// Samples: the narrowest pitch, and the gap kept between neighbouring sample labels.
const SAMPLE = Object.freeze({ pitch: 24, gap: 8 });
// The back wall past the first sample (beyond half a pitch), and past the shelves' right ends, where the zone letters sit.
const WALL = Object.freeze({ margin: 12, zoneRoom: 22 });
// Axes: gap from the axis to the scene, tick length, tick-to-label gap, value ticks, the widest heading, and the gap
// above the value axis to its heading.
const AXIS = Object.freeze({ gap: 12, tick: 5, labelGap: 6, ticks: 6, heading: 120, headingGap: 10 });
// Signal lanes above and below the scene: gap to the scene, gap between bracket and pill, gap between tracks, the gap
// kept between neighbours in one track, and the bracket's span past the first and last involved sample (in pitches).
const LANE = Object.freeze({ scene: 12, gap: 4, track: 6, neighbour: 10, reach: 0.32, bracket: "square", pill: "sm" });
// Limit labels right of the wall: gap from the wall and between a label's name and value.
const LIMIT = Object.freeze({ gap: 10, nameGap: 5, spacing: 4 });
// The method note under the sample axis.
const NOTE = Object.freeze({ gap: 14 });
// Mixes toward the card surface: the wall, and zones C, B and A from the center outward.
const TONE = Object.freeze({ wall: 0.45, zones: [0.9, 0.8, 0.68] });
// The bias constant d2 for a moving range of two consecutive samples: sigma = average moving range / d2.
const D2 = 1.128;
// The Western Electric rules: how many of the last `size` samples must lie more than `k` sigma from the mean on one side.
const RULES = Object.freeze([
  Object.freeze({ rule: 1, size: 1, count: 1, k: 3 }),
  Object.freeze({ rule: 2, size: 3, count: 2, k: 2 }),
  Object.freeze({ rule: 3, size: 5, count: 4, k: 1 }),
  Object.freeze({ rule: 4, size: 8, count: 8, k: 0 }),
]);

const FAR = 1e5;

function cabinet(x, y) {
  return ([a, b, c]) => [roundCoordinate(x + a + (DEPTH.total - c) * VIEW.dx), roundCoordinate(y - b - (DEPTH.total - c) * VIEW.dy)];
}

// The center line and sigma from the average moving range, summed exactly from the supplied values.
export function controlStatistics(values) {
  const mean = sumAmounts(values) / values.length;
  const ranges = values.slice(1).map((value, index) => Math.abs(sumAmounts([value, -values[index]])));
  const sigma = sumAmounts(ranges) / ranges.length / D2;
  return { mean, sigma, upper: mean + 3 * sigma, lower: mean - 3 * sigma };
}

// Every rule hit, merged into one signal per rule and side wherever the windows that fire overlap or touch: the samples
// where the rule fires, and the span from the first sample meeting the rule's condition to the last firing sample.
export function controlSignals(values, { mean, sigma }) {
  const beyond = (value, side, k) => side * (value - mean) > k * sigma;
  return RULES.flatMap(({ rule, size, count, k }) => [1, -1].flatMap((side) => {
    const groups = [];
    for (let index = size - 1; index < values.length; index++) {
      if (!beyond(values[index], side, k)) continue;
      const hits = Array.from({ length: size }, (_, offset) => index - size + 1 + offset).filter((at) => beyond(values[at], side, k));
      if (hits.length < count) continue;
      const current = groups.at(-1);
      if (current && hits[0] <= current.end + 1) {
        current.end = index;
        current.points.push(index);
      } else groups.push({ rule, side, start: hits[0], end: index, points: [index] });
    }
    return groups;
  })).sort((x, y) => x.start - y.start || x.rule - y.rule);
}

function signalLabel({ rule, side, start, end, points }, localize) {
  const where = side > 0 ? localize("upper") : localize("lower");
  if (rule === 1) return points.length > 1 ? localize("{0} beyond {1} limit", [points.length, where]) : localize("Beyond {0} limit", [where]);
  if (rule === 2) return localize("2 of 3 beyond zone B");
  if (rule === 3) return localize("4 of 5 beyond zone C");
  return localize(side > 0 ? "{0} in a row above center line" : "{0} in a row below center line", [end - start + 1]);
}

const decimalsOf = (value) => (String(value).split(".")[1] ?? "").length;
const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nx, ny] = ring[(index + 1) % ring.length];
  return sum + x * ny - nx * y;
}, 0)) / 2;
const facesPoints = (faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)];

// The solids back to front: the wall, its zone bands, then the ribbon split at each derived line with that line's shelf
// between the pieces below it and the pieces above it, so the glass covers what passes under it and is covered by what
// rises through it.
function controlScene(project, { points, wall, shelfEnd, lines, zones }) {
  const ribbon = [
    ...points.map(([a, b]) => [a, b + RIBBON.thickness / 2]),
    ...[...points].reverse().map(([a, b]) => [a, b - RIBBON.thickness / 2]),
  ];
  const edges = [-FAR, ...lines.map((line) => line.b), FAR];
  const bands = edges.slice(1).map((top, index) => intersectParts(ribbon, rect(-FAR, FAR, edges[index], top))
    .filter((rings) => area(rings[0]) > 0.5)
    .map((rings) => extrusionFaces(project, rings, DEPTH.total - DEPTH.ribbon, DEPTH.ribbon))
    .sort((x, y) => Math.min(...x.top.map(([px]) => px)) - Math.min(...y.top.map(([px]) => px))));
  const onWall = (a, b) => project([a, b, DEPTH.wall]);
  return {
    wall: extrusionFaces(project, [rect(wall.left, wall.right, 0, wall.top)], 0, DEPTH.wall),
    zones: zones.map((zone) => ({
      ...zone, points: rect(wall.left, wall.right, zone.from, zone.to).map(([a, b]) => onWall(a, b)), at: onWall(shelfEnd + WALL.zoneRoom / 2, (zone.from + zone.to) / 2),
    })),
    shelves: lines.map((line) => ({
      ...line,
      faces: extrusionFaces(project, [rect(wall.left, shelfEnd, line.b - SHELF.thickness, line.b)], DEPTH.wall, DEPTH.total - DEPTH.wall),
    })),
    bands,
  };
}

const scenePoints = (scene) => [
  ...facesPoints(scene.wall), ...scene.shelves.flatMap((shelf) => facesPoints(shelf.faces)), ...scene.bands.flat().flatMap(facesPoints),
];

// Greedy tracks: each signal takes the nearest track whose last occupant ends before it starts.
function assignLaneTracks(marks) {
  const ends = [];
  return [...marks].sort((x, y) => x.left - y.left).map((mark) => {
    let track = ends.findIndex((end) => end + LANE.neighbour <= mark.left);
    if (track < 0) track = ends.length;
    ends[track] = mark.right;
    return { ...mark, track };
  });
}

export function layoutControlChart({ observations, periodLabel, valueLabel, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const values = observations.map((observation) => observation.value);
  const stats = controlStatistics(values);
  const signals = controlSignals(values, stats);

  const places = Math.max(...values.map(decimalsOf)) + 1;
  const rounded = (value) => Number(value.toFixed(places));
  const scale = valueScale([...values, stats.lower, stats.upper], { ticks: AXIS.ticks });
  const heightOf = (value) => scale.position(value) * PLOT.height;

  const sampleTexts = observations.map((observation) => measureLines([observation.label], { style: TYPE_SCALE.small, measureText }));
  const pitch = Math.max(SAMPLE.pitch, evenCeil(Math.max(...sampleTexts.map((text) => text.width)) + SAMPLE.gap));
  const points = values.map((value, index) => [index * pitch, heightOf(value)]);
  const shelfEnd = (values.length - 1) * pitch + pitch / 2;
  const wall = { left: -pitch / 2 - WALL.margin, right: shelfEnd + WALL.zoneRoom, top: PLOT.height };

  const lineValues = [{ key: "LCL", value: stats.lower }, { key: "CL", value: stats.mean }, { key: "UCL", value: stats.upper }];
  const lines = lineValues.map((line) => ({ ...line, b: heightOf(line.value) }));
  const letter = measureLines(["A"], { style: TYPE_SCALE.smallStrong, measureText });
  const zones = [1, -1].flatMap((side) => ["C", "B", "A"].map((name, index) => {
    const [near, far] = [heightOf(stats.mean + side * index * stats.sigma), heightOf(stats.mean + side * (index + 1) * stats.sigma)];
    const from = Math.max(0, Math.min(near, far)), to = Math.min(PLOT.height, Math.max(near, far));
    return { name, level: index, from, to, text: to - from >= letter.height ? measureLines([name], { style: TYPE_SCALE.smallStrong, measureText }) : null };
  })).filter((zone) => zone.to > zone.from);
  const geometry = { points, wall, shelfEnd, lines, zones };

  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, b: heightOf(value), text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const headings = {
    value: wrapLines(unit ? `${valueLabel} (${unit})` : valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: AXIS.heading, wordCap: Infinity, measureText }),
    period: wrapLines(periodLabel, { style: TYPE_SCALE.smallStrong, maxWidth: AXIS.heading, wordCap: Infinity, measureText }),
  };
  const column = Math.ceil(Math.max(...ticks.map((tick) => tick.text.width + AXIS.tick + AXIS.labelGap), headings.value.width, headings.period.width));
  const axisX = padding + column;

  const draft = scenePoints(controlScene(cabinet(0, 0), geometry));
  const beadReach = markerExtent("md", "solid");
  const drawn = {
    minX: Math.min(...draft.map(([x]) => x)), maxX: Math.max(...draft.map(([x]) => x)),
    minY: Math.min(...draft.map(([, y]) => y), ...points.map(([, b]) => -b - beadReach)), maxY: Math.max(...draft.map(([, y]) => y), ...points.map(([, b]) => -b + beadReach)),
  };
  const originX = roundCoordinate(axisX + AXIS.gap - drawn.minX);

  const bracketDepth = measureBracket({}, { length: pitch, shape: LANE.bracket, side: "top" }).reach;
  const marks = signals.map((signal) => {
    const pill = measurePill(signalLabel(signal, localize), { size: LANE.pill, measureText });
    const from = originX + points[signal.start][0], to = originX + points[signal.end][0];
    const middle = (from + to) / 2;
    const span = signal.start === signal.end ? null : [roundCoordinate(from - pitch * LANE.reach), roundCoordinate(to + pitch * LANE.reach)];
    const pillX = roundCoordinate(Math.max(axisX + AXIS.gap, middle - pill.width / 2));
    return { signal, pill, pillX, span, left: Math.min(pillX, span?.[0] ?? Infinity), right: Math.max(pillX + pill.width, span?.[1] ?? -Infinity) };
  });
  const lanes = [1, -1].map((side) => assignLaneTracks(marks.filter((mark) => mark.signal.side === side)));
  const row = Math.max(0, ...marks.map((mark) => mark.pill.height)) + LANE.gap + bracketDepth;
  const laneHeight = (lane) => (lane.length ? (Math.max(...lane.map((mark) => mark.track)) + 1) * (row + LANE.track) - LANE.track + LANE.scene : 0);

  const sceneTop = padding + laneHeight(lanes[0]);
  const originY = roundCoordinate(Math.max(sceneTop - drawn.minY, padding + headings.value.height + AXIS.headingGap + PLOT.height));
  const project = cabinet(originX, originY);
  const scene = controlScene(project, geometry);
  const front = (a, b) => project([a, b, DEPTH.total]);
  const top = originY + drawn.minY, bottom = originY + drawn.maxY;

  const beads = new Set(signals.flatMap((signal) => signal.points));
  const samples = observations.map((observation, index) => {
    const [x, y] = front(...points[index]);
    return { index, x, y, text: sampleTexts[index], signal: beads.has(index) };
  });

  const placeLane = (lane, side) => lane.map((mark) => {
    const offset = mark.track * (row + LANE.track);
    const base = side > 0 ? top - LANE.scene - offset : bottom + LANE.scene + offset;
    const pillY = side > 0 ? base - bracketDepth - LANE.gap - mark.pill.height : base + bracketDepth + LANE.gap;
    const bracket = mark.span && { ...measureBracket({}, { length: mark.span[1] - mark.span[0], shape: LANE.bracket, side: side > 0 ? "top" : "bottom" }), x: mark.span[0], y: base };
    const sample = samples[mark.signal.start];
    const leader = mark.span ? null : side > 0
      ? { from: [sample.x, sample.y - beadReach - 2], to: [mark.pillX + mark.pill.width / 2, pillY + mark.pill.height] }
      : { from: [sample.x, sample.y + beadReach + 2], to: [mark.pillX + mark.pill.width / 2, pillY] };
    return { ...mark, pillY: roundCoordinate(pillY), bracket, leader };
  });
  const signalMarks = [...placeLane(lanes[0], 1), ...placeLane(lanes[1], -1)];

  const axisBottom = bottom + laneHeight(lanes[1]);
  const sampleAxis = { y: roundCoordinate(axisBottom + AXIS.gap), from: front(wall.left, 0)[0], to: front(shelfEnd, 0)[0] };
  const sampleY = sampleAxis.y + AXIS.tick + AXIS.labelGap;
  const sampleRow = Math.max(...sampleTexts.map((text) => text.height), headings.period.height);

  const wallRight = Math.max(...facesPoints(scene.wall).map(([x]) => x));
  const limitFormat = amountFormatter(lineValues.map((line) => rounded(line.value)), undefined, localize.language);
  const limits = scene.shelves.map((shelf) => {
    const name = measureLines([shelf.key], { style: TYPE_SCALE.smallStrong, measureText });
    const value = measureLines([limitFormat(rounded(shelf.value))], { style: TYPE_SCALE.small, measureText });
    return { key: shelf.key, name, value, center: project([shelfEnd, shelf.b, DEPTH.wall])[1], height: Math.max(name.height, value.height) };
  });
  const limitX = roundCoordinate(wallRight + LIMIT.gap);
  const limitBlocks = limits.map((limit, index) => ({ ...limit, y: roundCoordinate(limit.center - limit.height / 2), index }));
  limitBlocks.sort((x, y) => y.y - x.y).reduce((above, block) => {
    if (above !== null && block.y + block.height + LIMIT.spacing > above) block.y = roundCoordinate(above - LIMIT.spacing - block.height);
    return block.y;
  }, null);
  const limitRight = Math.max(...limitBlocks.map((block) => limitX + block.name.width + LIMIT.nameGap + block.value.width));

  const right = Math.max(originX + drawn.maxX, limitRight, ...signalMarks.map((mark) => mark.right));
  const noteText = localize("Center line: mean of the {0} samples. Control limits: 3 sigma either side, sigma from the average moving range. Zones C, B, A: 1, 2, 3 sigma. Beads mark samples where a Western Electric rule fires. Limits rounded.", [values.length]);
  const note = wrapLines(noteText, { style: TYPE_SCALE.small, maxWidth: Math.min(720, Math.max(240, right - axisX - AXIS.gap)), measureText });
  const noteY = sampleY + sampleRow + NOTE.gap;

  return {
    width: evenCeil(right + padding), height: evenCeil(noteY + note.height + padding),
    scene, samples, signalMarks, limitBlocks, limitX, headings, ticks: ticks.map((tick) => ({ ...tick, y: front(0, tick.b)[1] })),
    axis: { x: roundCoordinate(axisX), top: front(0, PLOT.height)[1], bottom: front(0, 0)[1] }, sampleAxis, sampleY,
    note, noteX: roundCoordinate(axisX + AXIS.gap), noteY,
  };
}

export function ControlChartBody({ layout, options, accent }) {
  const theme = useTheme(), { colors } = theme;
  const warning = STATUS_TONES.warning;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wall = mixHex(colors.rule, colors.surface, TONE.wall);
  const { scene } = layout;
  const shelfColor = (shelf) => (shelf.key === "CL" ? accent : colors.muted);
  const ribbon = (band, index) => band.map((faces, piece) => <StyleSolid key={`${index}-${piece}`} faces={faces} color={accent} treatment={paint} />);
  return <g>
    <StyleSolid faces={scene.wall} color={wall} treatment={paint} />
    {scene.zones.map((zone, index) => (
      <StyleShape key={index} points={zone.points} color={mixHex(accent, colors.surface, TONE.zones[zone.level])} treatment={paint} radius={0} />
    ))}
    {scene.zones.filter((zone) => zone.text).map((zone, index) => {
      const [x, y] = zone.at;
      return <TextLines key={index} textLines={zone.text} x={x} y={y - zone.text.height / 2} anchor="middle" textColor={accentShade(accent, theme)} />;
    })}
    {scene.bands.map((band, index) => <g key={index}>
      {index > 0 && <g opacity={SHELF.opacity}><StyleSolid faces={scene.shelves[index - 1].faces} color={shelfColor(scene.shelves[index - 1])} treatment={paint} /></g>}
      {ribbon(band, index)}
    </g>)}

    {layout.samples.map((sample) => (sample.signal
      ? <Marker key={sample.index} x={sample.x} y={sample.y} size="md" kind="solid" color={warning} />
      : <Marker key={sample.index} x={sample.x} y={sample.y} size="sm" color={accentShade(accent, theme)} />))}

    {layout.signalMarks.map((mark, index) => <g key={index}>
      {mark.bracket && <Bracket bracket={mark.bracket} x={mark.bracket.x} y={mark.bracket.y} lineColor={warning} />}
      {mark.leader && <Connector x1={mark.leader.from[0]} y1={mark.leader.from[1]} x2={mark.leader.to[0]} y2={mark.leader.to[1]} color={warning} lineWidth={1} dash="dotted" />}
      <Pill pill={mark.pill} x={mark.pillX} y={mark.pillY} variant="tint" color={warning} />
    </g>)}

    {layout.limitBlocks.map((block) => <g key={block.key}>
      <TextLines textLines={block.name} x={layout.limitX} y={block.y} textColor={block.key === "CL" ? accentShade(accent, theme) : colors.strong} />
      <TextLines textLines={block.value} x={layout.limitX + block.name.width + LIMIT.nameGap} y={block.y} textColor={colors.body} />
    </g>)}

    <Connector x1={layout.axis.x} y1={layout.axis.bottom} x2={layout.axis.x} y2={layout.axis.top} color={colors.line} lineWidth={1} />
    {layout.ticks.map((tick) => <g key={tick.value}>
      <Connector x1={layout.axis.x - AXIS.tick} y1={tick.y} x2={layout.axis.x} y2={tick.y} color={colors.line} lineWidth={1} />
      <TextLines textLines={tick.text} x={layout.axis.x - AXIS.tick - AXIS.labelGap} y={tick.y - tick.text.height / 2} anchor="end" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.headings.value} x={layout.axis.x} y={layout.axis.top - AXIS.headingGap - layout.headings.value.height} anchor="end" textColor={colors.strong} />

    <Connector x1={layout.sampleAxis.from} y1={layout.sampleAxis.y} x2={layout.sampleAxis.to} y2={layout.sampleAxis.y} color={colors.line} lineWidth={1} />
    {layout.samples.map((sample) => <g key={sample.index}>
      <Connector x1={sample.x} y1={layout.sampleAxis.y} x2={sample.x} y2={layout.sampleAxis.y + AXIS.tick} color={colors.line} lineWidth={1} />
      <TextLines textLines={sample.text} x={sample.x} y={layout.sampleY} anchor="middle" textColor={sample.signal ? accentShade(warning, theme) : colors.muted} />
    </g>)}
    <TextLines textLines={layout.headings.period} x={layout.axis.x} y={layout.sampleY} anchor="end" textColor={colors.strong} />
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
