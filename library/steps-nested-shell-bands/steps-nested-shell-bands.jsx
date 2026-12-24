import React from "react";
import {
  englishLabels,
  Badge, SOLID_FACE_RADIUS, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, anyBoxesOverlap, badgeDimensions, evenCeil,
  extrudedWalls, insidePolygon, itemColors, measureLines, prismFaceFills, rampColors, roundCoordinate, segmentBoxRange, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The innermost band's inner edge is a polyline of three runs bent round two corner centers: a lower leg leaning left
// (lean px left per px up) from the shared baseline to the left corner, an upper leg climbing right (climb px right per px
// up) rise px to the shoulder corner, and a level run to the right. Every edge of every band is the same polyline offset
// outward, its corners arcs about the same two centers of radius radius plus the offset, so all bands stay parallel and
// concentric. The lowest outer corner keeps leg px of straight leg above the baseline.
const SHELL = Object.freeze({ lean: 0.32, climb: 0.6, rise: 64, radius: 12, leg: 26 });
// Each band is width px across; neighboring bands sit at least gap px apart, more when their side labels need the pitch.
const BAND = Object.freeze({ width: 46, gap: 10 });
// Arcs are sampled at most step radians apart.
const ARC = Object.freeze({ step: Math.PI / 60 });
// Each band ends in a tab whose upper right corner rounds by top px and lower right corner by bottom px.
const TAB = Object.freeze({ top: 10, bottom: 24 });
// The level run's length from the shoulder line to the tab's tip: max px for the largest value (or the outermost band),
// min px for the smallest a tab can be while holding its number; a schematic set steps evenly between them.
export const REACH = Object.freeze({ min: 104, max: 400 });
// The plates have real thickness receding along offset (up and right, under the shared light): lit tops show along the
// run's upper edge and the shoulder, shaded sides along the legs' inner edges and the tab ends.
const WALL = Object.freeze({ offset: [4, -13] });
// The tab number sits inset px from the tab's tip, pad px clear of the band's outline.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, inset: 20, pad: 2 });
// The root badge in the innermost pocket, gap px clear of the innermost band.
const HUB = Object.freeze({ size: "xl", gap: 14 });
// Each band's text sits gap px right of its tab, centered on the band: the label (and value valueGap px after it) wrapped
// to label px, the description to description px titleGap px below; clearance px separates the blocks of neighboring bands.
const LABEL = Object.freeze({ gap: 14, label: 220, description: 300, valueGap: 8, titleGap: 2, clearance: 6 });
// The floor contact where every plate stands on the baseline: spread px past the outermost and innermost cuts and below
// the baseline.
const FLOOR = Object.freeze({ spread: 3 });
// The lit rim where a plate's front meets its top.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
const NOTE = Object.freeze({ gap: 16, scaled: "Length of each level run is to scale", schematic: "Schematic: band lengths show order only" });

const add = (point, vector, scale = 1) => [point[0] + vector[0] * scale, point[1] + vector[1] * scale];
const unit = ([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)];
const leftNormal = ([x, y]) => [y, -x];
const roundPoint = (point) => point.map(roundCoordinate);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const next = points[(index + 1) % points.length];
    return point[0] !== next[0] || point[1] !== next[1];
  });
}

function arc(center, radius, from, to) {
  const count = Math.max(2, Math.ceil((to - from) / ARC.step) + 1);
  return Array.from({ length: count }, (_, index) => {
    const angle = from + (to - from) * index / (count - 1);
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  });
}

// The shell's frame: the two corner centers, the directions and outward normals of its three runs, and the baseline.
function shellFrame(outermost) {
  const directions = [unit([-SHELL.lean, -1]), unit([SHELL.climb, -1]), [1, 0]];
  const normals = directions.map(leftNormal);
  const left = [0, 0];
  const shoulder = add(left, directions[1], SHELL.rise / -directions[1][1]);
  const angles = normals.map(([x, y]) => Math.atan2(y, x));
  while (angles[1] < angles[0]) angles[1] += Math.PI * 2;
  while (angles[2] < angles[1]) angles[2] += Math.PI * 2;
  const baseline = left[1] + (SHELL.radius + outermost) * normals[0][1] + SHELL.leg;
  return { directions, normals, left, shoulder, angles, baseline, datum: shoulder[0] };
}

// One edge offset outward from the innermost inner edge, from the baseline up to where it turns level at the shoulder line.
function edge(frame, offset) {
  const radius = SHELL.radius + offset;
  const corner = add(frame.left, frame.normals[0], radius);
  const start = add(corner, frame.directions[0], (frame.baseline - corner[1]) / frame.directions[0][1]);
  return [start, ...arc(frame.left, radius, frame.angles[0], frame.angles[1]), ...arc(frame.shoulder, radius, frame.angles[1], frame.angles[2])];
}

// One band's outline: its outer edge up and over the shoulder, the level run out to the rounded tab, and back along its
// inner edge to the baseline cut.
function bandOutline(frame, inner, outer, end) {
  const top = frame.shoulder[1] - SHELL.radius - outer, bottom = frame.shoulder[1] - SHELL.radius - inner;
  const tab = [
    ...arc([end - TAB.top, top + TAB.top], TAB.top, -Math.PI / 2, 0),
    ...arc([end - TAB.bottom, bottom - TAB.bottom], TAB.bottom, 0, Math.PI / 2),
  ];
  return withoutRepeats([...edge(frame, outer), ...tab, ...edge(frame, inner).reverse()].map(roundPoint));
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

function boxHitsPolygon(box, polygon) {
  const rect = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
  return boxCorners(box).some((corner) => insidePolygon(corner, [polygon]))
    || polygon.some((point, index) => segmentBoxRange(point, polygon[(index + 1) % polygon.length], rect));
}

function boxInside(box, polygon) {
  const rect = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
  return boxCorners(box).every((corner) => insidePolygon(corner, [polygon]))
    && polygon.every((point, index) => !segmentBoxRange(point, polygon[(index + 1) % polygon.length], rect));
}

export function layoutNestedShellBands({ stages, unit: valueUnit, valueLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), titleStyle = styleText(options).title;
  const count = stages.length, scaled = stages[0].value !== undefined;
  const format = scaled ? amountFormatter(stages.map((stage) => stage.value), { suffix: valueUnit }, localize.language) : undefined;
  const largest = scaled ? Math.max(...stages.map((stage) => stage.value)) : undefined;
  const reaches = stages.map((stage, index) => (scaled ? REACH.max * stage.value / largest : REACH.min + (REACH.max - REACH.min) * index / (count - 1)));
  if (reaches.some((reach) => reach < REACH.min)) throw new TextFitError("A stage value is too small beside the largest for its tab to hold its number");

  const texts = stages.map((stage) => {
    const label = wrapLines(stage.label, { style: titleStyle, maxWidth: LABEL.label, wordCap: Infinity, measureText });
    const value = scaled ? measureLines([format(stage.value)], { style: titleStyle, measureText }) : undefined;
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.description, wordCap: Infinity, measureText });
    const lastLine = measureLines([label.lines.at(-1)], { style: titleStyle, measureText }).width;
    const height = label.height + LABEL.titleGap + description.height;
    const width = Math.max(label.width, value ? lastLine + LABEL.valueGap + value.width : 0, description.width);
    return { label, value, description, lastLine, height, width };
  });
  const pitch = Math.max(BAND.width + BAND.gap, ...texts.map((text) => text.height + LABEL.clearance));
  const offsets = stages.map((_, index) => index * pitch);
  const frame = shellFrame(offsets.at(-1) + BAND.width);
  const ends = reaches.map((reach) => frame.datum + reach);

  const bands = stages.map((_, index) => {
    const outline = bandOutline(frame, offsets[index], offsets[index] + BAND.width, ends[index]);
    const walls = extrudedWalls(outline, WALL.offset);
    const center = frame.shoulder[1] - SHELL.radius - offsets[index] - BAND.width / 2;
    const number = measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER.style, measureText });
    const numberRight = ends[index] - NUMBER.inset;
    const numberBox = { left: numberRight - number.width - NUMBER.pad, right: numberRight + NUMBER.pad, top: center - number.height / 2 - NUMBER.pad, bottom: center + number.height / 2 + NUMBER.pad };
    if (numberBox.left < frame.datum || !boxInside(numberBox, outline)) throw new TextFitError(`Stage ${index + 1}'s number does not fit its tab`);
    return { outline, walls, center, number, numberAt: [roundCoordinate(numberRight), roundCoordinate(center - number.height / 2)] };
  });
  const solids = bands.flatMap((band) => [band.outline, ...band.walls.map((wall) => wall.points)]);

  const labels = texts.map((text, index) => {
    const top = bands[index].center - text.height / 2;
    let left = ends[index] + LABEL.gap;
    for (let attempt = 0; attempt <= solids.length; attempt++) {
      const box = { left, right: left + text.width, top, bottom: top + text.height };
      const hits = solids.filter((polygon) => boxHitsPolygon(box, polygon));
      if (!hits.length) return { ...text, box, left: roundCoordinate(left), top: roundCoordinate(top) };
      left = Math.max(...hits.flat().map((point) => point[0])) + LABEL.gap;
    }
    throw new Error(`Stage ${index + 1}'s text finds no clear place beside its tab`);
  });

  const hubSize = badgeDimensions(HUB.size).badgeSize;
  const pocketTop = frame.shoulder[1] - SHELL.radius;
  const hubTop = Math.max(pocketTop + HUB.gap, (pocketTop + frame.baseline - hubSize) / 2);
  const innerEdge = edge(frame, 0).filter((point) => point[1] >= hubTop - HUB.gap && point[1] <= hubTop + hubSize + HUB.gap);
  const hubLeft = Math.max(frame.datum, ...innerEdge.map((point) => point[0])) + HUB.gap;
  const hub = { left: roundCoordinate(hubLeft), top: roundCoordinate(hubTop), right: hubLeft + hubSize, bottom: hubTop + hubSize };
  const hubClearance = { left: hub.left - HUB.gap, right: hub.right + HUB.gap, top: hub.top - HUB.gap, bottom: hub.bottom };
  if (solids.some((polygon) => boxHitsPolygon(hubClearance, polygon))) throw new Error("The root badge does not fit under the innermost band");

  const noteLines = scaled ? [valueLabel, localize(NOTE.scaled)] : [localize(NOTE.schematic)];
  const note = noteLines.map((line, index) => wrapLines(line, { style: scaled && index === 0 ? TYPE_SCALE.smallStrong : TYPE_SCALE.small, maxWidth: LABEL.description, wordCap: Infinity, measureText }));
  const noteHeight = note.reduce((sum, block) => sum + block.height, 0);
  const noteLeft = labels[0].left;
  const noteTop = Math.max(labels[0].box.bottom + NOTE.gap, frame.baseline - noteHeight);
  const noteBox = { left: noteLeft, right: noteLeft + Math.max(...note.map((block) => block.width)), top: noteTop, bottom: noteTop + noteHeight };
  if (solids.some((polygon) => boxHitsPolygon(noteBox, polygon)) || anyBoxesOverlap([...labels.map((label) => label.box), hub, noteBox], 0)) {
    throw new Error("Shell band text overlaps");
  }

  const cuts = bands.flatMap((band) => band.outline.filter((point) => point[1] === roundCoordinate(frame.baseline)).map((point) => point[0]));
  const floorLeft = Math.min(...cuts) - FLOOR.spread, floorRight = Math.max(...cuts) + FLOOR.spread;
  const floor = [
    [floorLeft, frame.baseline + FLOOR.spread], [floorRight, frame.baseline + FLOOR.spread],
    [floorRight + WALL.offset[0], frame.baseline + WALL.offset[1]], [floorLeft + WALL.offset[0], frame.baseline + WALL.offset[1]],
  ].map(roundPoint);

  const ink = [...solids.flat(), ...floor, ...[...labels.map((label) => label.box), hub, noteBox].flatMap(boxCorners)];
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    bands, labels, hub, floor,
    scaled,
    note: { blocks: note, left: roundCoordinate(noteLeft), top: roundCoordinate(noteTop) },
  };
}

// The tab number reads its ink inside its band's own contrast context.
function TabNumber({ number, at }) {
  const { colors } = useTheme();
  return <TextLines textLines={number} x={at[0]} y={at[1]} anchor="end" textColor={colors.strong} />;
}

export function NestedShellBandsBody({ layout, options, hubIcon }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const count = layout.bands.length;
  const bases = options.colors === "palette"
    ? itemColors(count, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.6, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  const order = layout.bands.map((_, index) => count - 1 - index);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <SolidShadow points={layout.floor} kind="contact" />
      {order.map((index) => {
        const fills = prismFaceFills(bases[index], theme);
        return <g key={`walls-${index}`}>
          {layout.bands[index].walls.map((wall, part) => (
            <StyleShape key={part} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
          ))}
        </g>;
      })}
      {order.map((index) => {
        const band = layout.bands[index];
        return <g key={`front-${index}`}>
          <StyleShape points={band.outline} color={bases[index]} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
            <TabNumber number={band.number} at={band.numberAt} />
          </StyleShape>
          {lit && band.walls.filter((wall) => wall.facing === "top").map((wall, part) => (
            <polyline key={part} points={toPoints(wall.points.slice(0, wall.points.length / 2))} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>;
      })}
      <Badge icon={hubIcon} size={HUB.size} shape="hexagon" x={layout.hub.left} y={layout.hub.top} color={accent} />
      {layout.labels.map((label, index) => <g key={`label-${index}`}>
        <TextLines textLines={label.label} x={label.left} y={label.top} textColor={colors.strong} />
        {label.value && <TextLines textLines={label.value} x={roundCoordinate(label.left + label.lastLine + LABEL.valueGap)} y={roundCoordinate(label.top + label.label.height - label.value.height)} textColor={colors.muted} />}
        <TextLines textLines={label.description} x={label.left} y={roundCoordinate(label.top + label.label.height + LABEL.titleGap)} textColor={colors.muted} />
      </g>)}
      {layout.note.blocks.map((block, index) => (
        <TextLines key={`note-${index}`} textLines={block} x={layout.note.left} y={roundCoordinate(layout.note.top + layout.note.blocks.slice(0, index).reduce((sum, previous) => sum + previous.height, 0))} textColor={index === 0 && layout.scaled ? colors.body : colors.muted} />
      ))}
    </g>
  </g>;
}
