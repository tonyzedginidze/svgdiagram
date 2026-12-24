import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, mixHex, prismFaceFills, roundCoordinate,
  scopedId, seriesColors, shareTexts, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Depth recedes up and to the right: one unit of depth moves a point x px right and y px up the page.
const VIEW = Object.freeze({ x: 0.5, y: 0.3 });
// The whole's beam is thickness px thick and every part's beam its exact share of it; beams are slabs from front to
// back depth, the whole's beam runs lead px before the prism, and beam fills sit pastel toward the card surface.
const BEAM = Object.freeze({ thickness: 120, front: 30, back: 60, lead: 110, pastel: 0.06, neutral: 0.45 });
// The glass prism: a triangle at least minHeight px tall and depth deep, whose entry and exit spans use at most span of
// its height around center of it; its glass sits glass of the way from the accent to the card surface, the beam
// inside shows through at through opacity, its hidden edges mixed hidden toward
// the theme's ink.
const PRISM = Object.freeze({ depth: 90, minHeight: 200, span: 0.62, center: 0.56, glass: 0.72, through: 0.4, hidden: 0.18 });
// Beams fan at most maxAngle degrees from level and run at least minLength px past the exit window's farthest point.
const FAN = Object.freeze({ maxAngle: 26, minLength: 150, rounds: 40 });
// Part labels: text width, gap past each beam's end cap, gap between stacked slots, gap between lines; the source
// label's text width.
const LABEL = Object.freeze({ width: 200, gap: 16, slotGap: 14, lineGap: 2, sourceWidth: 150 });

const ROOT3 = Math.sqrt(3);
// The triangle's apex sits at the origin of the page plane (y down); its slopes run at 60 degrees to the base.
const leftSlopeX = (y) => -y / ROOT3;
const exitPoint = (along) => [along / 2, (along * ROOT3) / 2];
// How much of the exit slope a beam of unit thickness leaving at angle turn (radians, down positive) covers.
const windowPerThickness = (turn) => 1 / Math.cos(turn + Math.PI / 6);

// The visible faces of a slab whose page-plane profile is extruded from front to back depth, lit from above: the
// largest upward face is its top, the front its base color and faces turned right shaded.
function slabFaces(page, ring, front, back) {
  const project = ([a, b, height]) => page([a, -b, back - height]);
  const faces = extrusionFaces(project, [ring.map(([x, y]) => [x, -y])], 0, back - front);
  const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0));
  const largest = (sides) => sides.reduce((best, side) => (!best || area(side.points) > area(best.points) ? side : best), null);
  const top = largest(faces.sides.filter((side) => side.facing === "left")) ?? largest(faces.sides);
  return { top: top.points, sides: [...faces.sides.filter((side) => side !== top), { facing: "left", points: faces.top }] };
}

function measureLabel(part, index, { format, shares, unit, style, measureText }) {
  const title = wrapLines(part.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const amount = format(part.value);
  const figure = wrapLines(unit === "%" ? amount : `${amount} · ${shares[index]}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  return { title, figure, description, height: title.height + figure.height + description.height + LABEL.lineGap * 2 };
}

// Fans the beams so each ends level with its own label slot: angles, the exit window they share on the prism's slope,
// the prism's size and the common end all depend on one another, so they are settled together.
function settleFan(thicknesses, labelHeights) {
  const limit = Math.tan((FAN.maxAngle * Math.PI) / 180);
  let turns = thicknesses.map(() => 0), fan;
  for (let round = 0; round < FAN.rounds; round++) {
    const spans = thicknesses.map((thickness, index) => thickness * windowPerThickness(turns[index]));
    const windowLength = spans.reduce((sum, span) => sum + span, 0);
    const height = Math.max(PRISM.minHeight, Math.max((windowLength * ROOT3) / 2, BEAM.thickness) / PRISM.span);
    const center = height * PRISM.center;
    const marks = spans.reduce((list, span) => [...list, list.at(-1) + span], [(2 * center) / ROOT3 - windowLength / 2]);
    const middles = spans.map((_, index) => exitPoint((marks[index] + marks[index + 1]) / 2));
    const slots = thicknesses.map((thickness, index) => Math.max(labelHeights[index], thickness / Math.cos(turns[index])));
    const stack = slots.reduce((sum, slot) => sum + slot, 0) + LABEL.slotGap * (slots.length - 1);
    const levels = slots.map((slot, index) => center - stack / 2 + slots.slice(0, index).reduce((sum, previous) => sum + previous + LABEL.slotGap, 0) + slot / 2);
    const end = Math.max(
      Math.max(...middles.map(([x]) => x)) + FAN.minLength,
      ...middles.map(([x, y], index) => x + Math.abs(levels[index] - y) / limit),
    );
    turns = middles.map(([x, y], index) => Math.atan2(levels[index] - y, end - x));
    fan = { height, center, marks, levels, end, turns };
  }
  fan.turns.forEach((turn, index) => {
    if (Math.abs(Math.tan(turn)) > limit + 1e-6) throw new Error("A prism beam leaves steeper than the fan allows");
    if (index && turn <= fan.turns[index - 1]) throw new Error("Prism beams must open apart as they leave the window");
  });
  return fan;
}

export function layoutPrismSplit({ sourceLabel, total, unit, parts }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = parts.map((part) => part.value);
  const format = amountFormatter([total, ...values], { suffix: unit }, localize.language);
  const shares = shareTexts(values, localize.language);
  const labels = parts.map((part, index) => measureLabel(part, index, { format, shares, unit, style, measureText }));
  const source = {
    title: wrapLines(sourceLabel, { style: style.title, maxWidth: LABEL.sourceWidth, wordCap: Infinity, measureText }),
    figure: wrapLines(format(total), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.sourceWidth, wordCap: Infinity, measureText }),
  };
  source.height = source.title.height + LABEL.lineGap + source.figure.height;
  source.width = Math.ceil(Math.max(source.title.width, source.figure.width));

  const thicknesses = values.map((value) => (BEAM.thickness * value) / total);
  const fan = settleFan(thicknesses, labels.map((label) => label.height));
  const half = BEAM.thickness / 2, top = fan.center - half, bottom = fan.center + half;
  const triangle = [[0, 0], [fan.height / ROOT3, fan.height], [-fan.height / ROOT3, fan.height]];
  const start = leftSlopeX(bottom) - BEAM.lead;
  const entry = [[leftSlopeX(top), top], [leftSlopeX(bottom), bottom]];
  const exit = [exitPoint(fan.marks[0]), exitPoint(fan.marks.at(-1))];
  const wholeRing = [[start, top], entry[0], entry[1], [start, bottom]];
  const glassRing = [[start, top], entry[0], exit[0], exit[1], entry[1], [start, bottom]];
  const beamRings = fan.turns.map((turn, index) => {
    const [from, to] = [exitPoint(fan.marks[index]), exitPoint(fan.marks[index + 1])];
    const reach = ([x, y]) => [fan.end, y + (fan.end - x) * Math.tan(turn)];
    return [from, reach(from), reach(to), to];
  });

  const scene = (x, y) => {
    const page = ([u, v, depth]) => [roundCoordinate(x + u + depth * VIEW.x), roundCoordinate(y + v - depth * VIEW.y)];
    const prism = slabFaces(page, triangle, 0, PRISM.depth);
    const back = triangle.map(([u, v]) => page([u, v, PRISM.depth]));
    const front = triangle.map(([u, v]) => page([u, v, 0]));
    const labelX = page([fan.end, 0, BEAM.back])[0] + LABEL.gap;
    return {
      whole: slabFaces(page, wholeRing, BEAM.front, BEAM.back),
      prism,
      glass: glassRing.map(([u, v]) => page([u, v, BEAM.front])),
      hidden: [[back[0], back[2]], [back[2], back[1]], [front[2], back[2]]],
      beams: beamRings.map((ring) => slabFaces(page, ring, BEAM.front, BEAM.back)),
      labels: labels.map((label, index) => ({ ...label, x: labelX, y: page([0, fan.levels[index], BEAM.front])[1] - label.height / 2 })),
      source: { ...source, x: page([start, 0, BEAM.front])[0] - LABEL.gap, y: page([0, fan.center, BEAM.front])[1] - source.height / 2 },
    };
  };
  const extent = (built) => {
    const points = [built.whole, built.prism, ...built.beams].flatMap((faces) => [faces.top, ...faces.sides.map((side) => side.points)]).flat();
    return {
      minX: Math.min(...points.map(([px]) => px), built.source.x - built.source.width),
      maxX: Math.max(...points.map(([px]) => px), ...built.labels.map((label) => label.x + Math.max(label.title.width, label.figure.width, label.description.width))),
      minY: Math.min(...points.map(([, py]) => py), built.source.y, ...built.labels.map((label) => label.y)),
      maxY: Math.max(...points.map(([, py]) => py), built.source.y + built.source.height, ...built.labels.map((label) => label.y + label.height)),
    };
  };
  const draft = extent(scene(0, 0));
  const built = scene(padding - draft.minX, padding - draft.minY);
  const bounds = extent(built);
  return { ...built, width: evenCeil(bounds.maxX + padding), height: evenCeil(bounds.maxY + padding) };
}

export function PrismSplitBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.beams.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const glass = mixHex(theme.colors.accent, theme.colors.surface, PRISM.glass);
  const white = mixHex(theme.colors.muted, theme.colors.surface, BEAM.neutral);
  const silhouette = [layout.prism.top, ...layout.prism.sides.map((side) => side.points)];
  const clipId = scopedId("prism-glass", silhouette.flat().flat());
  const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");
  return <g>
    <StyleSolid faces={layout.whole} color={white} treatment={paint} />
    <StyleSolid faces={layout.prism} color={glass} treatment={paint} />
    <defs><clipPath id={clipId}>{silhouette.map((points, index) => <polygon key={index} points={pointsOf(points)} />)}</clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <polygon points={pointsOf(layout.glass)} fill={white} fillOpacity={PRISM.through} />
      {layout.hidden.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={mixHex(prismFaceFills(glass, theme).left, theme.colors.strong, PRISM.hidden)} lineWidth={1} />)}
    </g>
    {layout.beams.map((faces, index) => ({ faces, index })).reverse().map(({ faces, index }) => (
      <StyleSolid key={index} faces={faces} color={mixHex(tones[index], theme.colors.surface, BEAM.pastel)} treatment={paint} />
    ))}
    <TextLines textLines={layout.source.title} x={layout.source.x} y={layout.source.y} anchor="end" textColor={theme.colors.strong} />
    <TextLines textLines={layout.source.figure} x={layout.source.x} y={layout.source.y + layout.source.title.height + LABEL.lineGap} anchor="end" textColor={theme.colors.muted} />
    {layout.labels.map((label, index) => {
      const figureY = label.y + label.title.height + LABEL.lineGap;
      return <g key={index}>
        <TextLines textLines={label.title} x={label.x} y={label.y} textColor={accentShade(tones[index], theme)} />
        <TextLines textLines={label.figure} x={label.x} y={figureY} textColor={theme.colors.strong} />
        <TextLines textLines={label.description} x={label.x} y={figureY + label.figure.height + LABEL.lineGap} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
