import React from "react";
import {
  englishLabels,
  STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, contactShadow, evenCeil, extrusionFaces, isometricProjection, mixHex, paletteColor,
  roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid unit across the floor, seen from elevation degrees above it, low enough that heights read.
const GRID = Object.freeze({ unitX: 22, elevation: 20 });
// The spring in grid units: coil radius, number of turns, wire thickness, length with no load (between the plates),
// and samples per turn. Closed coils stack the wire turns + 1 deep.
const SPRING = Object.freeze({ radius: 1.25, turns: 6, wire: 0.32, free: 7, samples: 24 });
const SOLID_LENGTH = SPRING.wire * (SPRING.turns + 1);
// Round end plates, the square weight on top, the pitch between springs, and polygon sides for round shapes.
const PLATE = Object.freeze({ radius: 1.7, thickness: 0.35, sides: 36 });
const WEIGHT = Object.freeze({ size: 2.3, height: 1.1 });
const ROW = Object.freeze({ pitch: 5 });
// Steel: the front wire is slate mixed pale toward the surface, the back wire shaded toward the ink; a thin highlight
// runs along the front wire.
const STEEL = Object.freeze({ pale: 0.25, back: 0.35, highlight: 0.55, highlightWidth: 1.4 });
const SHADOW = Object.freeze({ contact: 0.15 });
// Text: label wrap width, gap below the plates, line gaps, guide labels' gap to the left of the row and their dash.
const LABEL = Object.freeze({ width: 100, wordCap: 200, gap: 18, lineGap: 2, guideGap: 10, dash: "4 4" });

const radians = (degrees) => (degrees * Math.PI) / 180;
const project = isometricProjection({
  x: 0, y: 0, unitX: GRID.unitX, unitY: GRID.unitX * Math.sin(radians(GRID.elevation)), unitZ: GRID.unitX * Math.SQRT2 * Math.cos(radians(GRID.elevation)),
});
const disk = ([u, v], radius) => Array.from({ length: PLATE.sides }, (_, index) => {
  const angle = (index * 2 * Math.PI) / PLATE.sides;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// The spring's length under a load: linear from free length at no load to closed coils at capacity, and closed beyond.
const loadedLength = (value, capacity) => SPRING.free - (SPRING.free - SOLID_LENGTH) * Math.min(value / capacity, 1);

// The helix from z to z + length around center, split into runs on the far side and the near side of the coil (the
// viewer looks toward -u, -v, so a point is near when cos + sin of its angle is positive).
function helixRuns(center, z, length) {
  const steps = SPRING.turns * SPRING.samples, runs = [];
  for (let step = 0; step <= steps; step++) {
    const angle = (step * 2 * Math.PI) / SPRING.samples, near = Math.cos(angle) + Math.sin(angle) > 0;
    const rise = SPRING.wire / 2 + ((length - SPRING.wire) * step) / steps;
    const point = project([center[0] + SPRING.radius * Math.cos(angle), center[1] + SPRING.radius * Math.sin(angle), z + rise]);
    if (!runs.length || runs.at(-1).near !== near) runs.push({ near, points: runs.length ? [runs.at(-1).points.at(-1), point] : [point] });
    else runs.at(-1).points.push(point);
  }
  return runs;
}

function springAt(index, resource) {
  const center = [(index * ROW.pitch) / 2, (-index * ROW.pitch) / 2];
  const length = loadedLength(resource.value, resource.capacity), top = PLATE.thickness + length;
  const half = WEIGHT.size / 2;
  const square = [[center[0] - half, center[1] - half], [center[0] + half, center[1] - half], [center[0] + half, center[1] + half], [center[0] - half, center[1] + half]];
  const base = disk(center, PLATE.radius);
  return {
    resource, over: resource.value > resource.capacity,
    base: extrusionFaces(project, [base], 0, PLATE.thickness),
    coil: helixRuns(center, PLATE.thickness, length),
    plate: extrusionFaces(project, [disk(center, PLATE.radius)], top, PLATE.thickness),
    weight: extrusionFaces(project, [square], top + PLATE.thickness, WEIGHT.height),
    contact: contactShadow(project, base, 0, SHADOW.contact),
    foot: project([center[0], center[1], 0]),
    front: project([center[0] + PLATE.radius * Math.SQRT1_2, center[1] + PLATE.radius * Math.SQRT1_2, 0]),
  };
}

export function layoutCoilSprings({ resources, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const springs = resources.map((resource, index) => springAt(index, resource));
  const solidPoints = springs.flatMap((spring) => [...spring.contact, ...spring.weight.top, ...spring.base.sides.flatMap((side) => side.points)]);
  const solids = extentOf(solidPoints);
  const format = amountFormatter(resources.flatMap((resource) => [resource.value, resource.capacity]), undefined, localize.language);
  const labelTop = Math.ceil(solids.maxY + LABEL.gap);
  const labels = springs.map((spring) => {
    const { label, value, capacity } = spring.resource;
    const parts = [
      { lines: wrap(localize.decimal(`${Math.round((value / capacity) * 100)}%`), style.title), tone: spring.over ? "over" : "strong" },
      { lines: wrap(label, TYPE_SCALE.bodyStrong), tone: "strong" },
      { lines: wrap(localize("{0} of {1} {2}", [format(value), format(capacity), unit]), TYPE_SCALE.small), tone: "muted" },
    ];
    let y = labelTop;
    parts.forEach((part) => {
      part.y = y;
      y += part.lines.height + LABEL.lineGap;
    });
    return { x: spring.foot[0], parts, bottom: y - LABEL.lineGap, width: Math.max(...parts.map((part) => part.lines.width)) };
  });
  const rowLeft = springs[0].foot[0] - PLATE.radius * GRID.unitX * Math.SQRT2, rowRight = springs.at(-1).foot[0] + PLATE.radius * GRID.unitX * Math.SQRT2;
  const guides = [[0, SPRING.free], [1, SOLID_LENGTH]].map(([share, length]) => {
    const y = project([WEIGHT.size / 2, WEIGHT.size / 2, PLATE.thickness * 2 + length])[1];
    const text = wrap(localize.decimal(`${share * 100}%`), TYPE_SCALE.small);
    return { y, text, x1: rowLeft, x2: rowRight, labelX: rowLeft - LABEL.guideGap, labelY: roundCoordinate(y - text.height / 2) };
  });
  const bounds = extentOf([
    ...solidPoints, ...guides.flatMap((guide) => [[guide.labelX - guide.text.width, guide.labelY], [guide.x2, guide.y]]),
    ...labels.flatMap((label) => [[label.x - label.width / 2, labelTop], [label.x + label.width / 2, label.bottom]]),
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, springs, labels, guides };
}

function Wire({ points, color, width }) {
  return <polyline points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

export function CoilSpringsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = mixHex(paletteColor("slate"), colors.surface, STEEL.pale), steelBack = mixHex(steel, colors.strong, STEEL.back);
  const wireWidth = SPRING.wire * GRID.unitX;
  const tone = { strong: colors.strong, muted: colors.muted, over: STATUS_TONES.negative };
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    {layout.guides.map((guide, index) => <g key={index}>
      <line x1={guide.x1} y1={guide.y} x2={guide.x2} y2={guide.y} stroke={colors.muted} strokeWidth={1} strokeDasharray={LABEL.dash} />
      <TextLines textLines={guide.text} x={guide.labelX} y={guide.labelY} anchor="end" textColor={colors.muted} />
    </g>)}
    {layout.springs.map((spring, index) => <g key={index}>
      <SolidShadow points={spring.contact} kind="contact" />
      <StyleSolid faces={spring.base} color={steel} treatment={paint} />
      {spring.coil.filter((run) => !run.near).map((run, at) => <Wire key={`back-${at}`} points={run.points} color={steelBack} width={wireWidth} />)}
      {spring.coil.filter((run) => run.near).map((run, at) => <g key={`front-${at}`}>
        <Wire points={run.points} color={steel} width={wireWidth} />
        <polyline points={run.points.map((point) => [point[0], point[1] - wireWidth / 4].join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={STEEL.highlight} strokeWidth={STEEL.highlightWidth} strokeLinecap="round" />
      </g>)}
      <StyleSolid faces={spring.plate} color={steel} treatment={paint} />
      <StyleSolid faces={spring.weight} color={spring.over ? STATUS_TONES.negative : accent} treatment={paint} />
    </g>)}
    {layout.labels.map((label, index) => label.parts.map((part, at) => (
      <TextLines key={`${index}-${at}`} textLines={part.lines} x={label.x} y={part.y} anchor="middle" textColor={tone[part.tone]} />
    )))}
  </g>;
}
