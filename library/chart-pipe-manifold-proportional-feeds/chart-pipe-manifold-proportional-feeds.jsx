import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, cylinderFaces, evenCeil, extrusionFaces, isometricProjection, itemColors,
  mixHex, roundCoordinate, shareTexts, styleGeometry, styleText, sumAmounts, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page units per grid unit, and how far the header's axis turns from the floor's u axis toward the page's horizontal.
const VIEW = Object.freeze({ unitX: 0.82, unitY: 0.34, unitZ: 1, turn: Math.PI / 6 });
// The header's diameter at the total; how far a flange stands proud of its pipe and how thick it is along the pipe; the
// outlet's wall around its bore; the clear run between a flange and the branch after it; the header's run past the
// last branch; the points sampled around the header's and branches' circles.
const PIPE = Object.freeze({ diameter: 76, lip: 5, flange: 8, wall: 5, clear: 12, tail: 64, segments: 32 });
// Every hopper's mouth radius, height and rim; how far its neck stands above the widest header; how far its open
// interior darkens toward the theme's ink.
const HOPPER = Object.freeze({ mouth: 40, height: 54, rim: 4, rise: 30, interior: 0.35 });
// Source labels stand gap above their hopper's mouth, at most width wide, spread apart; the outlet's flow arrow starts
// reach past the bore's rim and runs arrow long, its label arrowGap past it; the scale note sits note under the header.
const LABEL = Object.freeze({ width: 128, gap: 12, spread: 24, lineGap: 2, reach: 6, arrow: 30, arrowGap: 10, note: 14, noteWidth: 420 });
// How far the outlet's bore darkens toward the theme's ink.
const BORE_SHADE = 0.4;

const floorAt = (along, depth) => [along * Math.cos(VIEW.turn) + depth * Math.sin(VIEW.turn), -along * Math.sin(VIEW.turn) + depth * Math.cos(VIEW.turn)];

// The header is extruded along its own axis: its profile plane is [depth, height] across the pipe.
const headerView = (project) => ([depth, height, along]) => project([...floorAt(along, depth), height]);

const circle = (radius) => Array.from({ length: PIPE.segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / PIPE.segments;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
});

// A run of the header from start, length long: its visible wall as one lit face and its end toward the viewer as its top.
function pipeFaces(project, start, length, radius) {
  const faces = extrusionFaces(headerView(project), [circle(radius)], start, length);
  const [[outline]] = unionParts(faces.sides.map((side) => side.points));
  return { top: faces.top, sides: [{ facing: "left", points: outline.map((point) => point.map(roundCoordinate)) }] };
}

// A branch pipe standing on the header at along: its front wall from where it meets the header's round top (the T's
// saddle) up to top. Its top, the front half of its rim, hides under the hopper.
function branchFaces(project, along, radius, headerRadius, top) {
  const [u, v] = floorAt(along, 0);
  const angles = Array.from({ length: PIPE.segments / 2 + 1 }, (_, step) => (3 * Math.PI) / 4 - (step * 2 * Math.PI) / PIPE.segments);
  const at = (angle, height) => project([u + radius * Math.cos(angle), v + radius * Math.sin(angle), height]);
  const saddle = (angle) => Math.sqrt(Math.max(0, headerRadius ** 2 - (radius * Math.sin(angle + VIEW.turn)) ** 2));
  return {
    top: angles.map((angle) => at(angle, top)),
    sides: [{ facing: "round", points: [...angles.map((angle) => at(angle, saddle(angle))), ...[...angles].reverse().map((angle) => at(angle, top))] }],
  };
}

const facePoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

export function layoutPipeManifold({ parts, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = parts.map((part) => part.value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const scale = PIPE.diameter / 2 / total;
  const radii = values.map((value) => value * scale);
  const running = values.map((_, index) => sumAmounts(values.slice(0, index + 1)) * scale);
  const stack = (blocks) => ({ blocks, width: Math.ceil(Math.max(...blocks.map((block) => block.width))), height: blocks.reduce((sum, block) => sum + block.height, 0) + LABEL.lineGap * (blocks.length - 1) });
  const texts = parts.map((part, index) => stack([
    wrapLines(part.name, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wrapLines(format(part.value), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wrapLines(localize("{0} of total", [shares[index]]), { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
  ]));
  const outletText = stack([
    wrapLines(totalLabel, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wrapLines(format(total), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
  ]);
  const note = wrapLines(localize("Pipe diameters drawn to scale with each amount · shares rounded"), { style: TYPE_SCALE.small, maxWidth: LABEL.noteWidth, measureText });

  const pageRate = (Math.cos(VIEW.turn) + Math.sin(VIEW.turn)) * VIEW.unitX;
  const hopperWidth = 2 * Math.SQRT2 * VIEW.unitX * HOPPER.mouth;
  const pitch = (Math.max(hopperWidth, ...texts.map((text) => text.width)) + LABEL.spread) / pageRate;
  const centers = radii.map((_, index) => radii[0] + PIPE.clear + index * pitch);
  const joints = centers.map((center, index) => center - radii[index] - PIPE.clear - PIPE.flange);
  const end = centers.at(-1) + PIPE.tail;
  const runs = [
    { start: -PIPE.flange, length: PIPE.flange, radius: running[0] + PIPE.lip },
    ...centers.flatMap((_, index) => {
      const start = index ? joints[index] + PIPE.flange : 0, stop = index < centers.length - 1 ? joints[index + 1] : end;
      return [...(index ? [{ start: joints[index], length: PIPE.flange, radius: running[index] + PIPE.lip }] : []), { start, length: stop - start, radius: running[index] }];
    }),
  ];
  const neck = PIPE.diameter / 2 + HOPPER.rise, mouth = neck + HOPPER.height;

  const build = (project) => {
    const header = runs.map((run) => pipeFaces(project, run.start, run.length, run.radius));
    const view = headerView(project);
    const bore = circle(running.at(-1) - PIPE.wall).map(([depth, height]) => view([depth, height, end]));
    const sources = centers.map((center, index) => {
      const [u, v] = floorAt(center, 0);
      const hopper = cylinderFaces(project, [u, v, neck], radii[index], HOPPER.height, HOPPER.mouth);
      const top = Math.min(...hopper.top.map(([, y]) => y)), [x] = project([u, v, mouth]);
      return {
        index, text: texts[index], textX: x, textY: roundCoordinate(top - LABEL.gap - texts[index].height),
        branch: branchFaces(project, center, radii[index], running[index], neck),
        hopper, interior: cylinderFaces(project, [u, v, mouth], HOPPER.mouth - HOPPER.rim, 0).top,
      };
    });
    const [centerX, centerY] = view([0, 0, end]), [aheadX, aheadY] = view([0, 0, end + 100]);
    const direction = [(aheadX - centerX) / Math.hypot(aheadX - centerX, aheadY - centerY), (aheadY - centerY) / Math.hypot(aheadX - centerX, aheadY - centerY)];
    const capReach = Math.max(...header.at(-1).top.map(([x, y]) => (x - centerX) * direction[0] + (y - centerY) * direction[1]));
    const along = (distance) => [centerX + direction[0] * distance, centerY + direction[1] * distance].map(roundCoordinate);
    const arrow = { from: along(capReach + LABEL.reach), to: along(capReach + LABEL.reach + LABEL.arrow) };
    const outlet = { text: outletText, x: roundCoordinate(arrow.to[0] + LABEL.arrowGap), y: roundCoordinate(arrow.to[1] - outletText.height / 2) };
    const headerPoints = header.flatMap(facePoints);
    const notePlace = { x: Math.min(...headerPoints.map(([x]) => x)), y: roundCoordinate(Math.max(...headerPoints.map(([, y]) => y)) + LABEL.note) };
    const points = [
      ...headerPoints, ...sources.flatMap((source) => [source.branch, source.hopper].flatMap(facePoints)),
      ...sources.flatMap((source) => [[source.textX - source.text.width / 2, source.textY], [source.textX + source.text.width / 2, source.textY]]),
      [outlet.x + outletText.width, outlet.y], [outlet.x, outlet.y + outletText.height], [notePlace.x + note.width, notePlace.y + note.height],
    ];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { header, bore, sources, arrow, outlet, note: { textLines: note, ...notePlace }, bounds };
  };
  const draft = build(isometricProjection({ x: 0, y: 0, ...VIEW })).bounds;
  const scene = build(isometricProjection({ x: Math.ceil(padding - draft.minX), y: Math.ceil(padding - draft.minY), ...VIEW }));
  return { ...scene, width: evenCeil(scene.bounds.maxX + padding), height: evenCeil(scene.bounds.maxY + padding) };
}

function TextStack({ text, x, y, anchor, colors }) {
  let top = y;
  return <g>
    {text.blocks.map((block, index) => {
      const at = top;
      top += block.height + LABEL.lineGap;
      return <TextLines key={index} textLines={block} x={x} y={at} anchor={anchor} textColor={colors[index]} />;
    })}
  </g>;
}

export function PipeManifoldBody({ layout, options }) {
  const theme = useTheme();
  const tones = itemColors(layout.sources.length, { ...options, accent: theme.colors.accent, palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = theme.colors.line;
  return <g>
    {layout.header.map((faces, index) => <StyleSolid key={index} faces={faces} color={steel} treatment={paint} />)}
    <polygon points={layout.bore.join(" ")} fill={mixHex(steel, theme.colors.strong, BORE_SHADE)} />
    {layout.sources.map((source) => {
      const tone = tones[source.index];
      return <g key={source.index}>
        <StyleSolid faces={source.branch} color={tone} treatment={paint} />
        <StyleSolid faces={source.hopper} color={tone} treatment={paint} />
        <polygon points={source.interior.join(" ")} fill={mixHex(tone, theme.colors.strong, HOPPER.interior)} />
        <TextStack text={source.text} x={source.textX} y={source.textY} anchor="middle" colors={[theme.colors.strong, accentShade(tone, theme), theme.colors.muted]} />
      </g>;
    })}
    <Connector x1={layout.arrow.from[0]} y1={layout.arrow.from[1]} x2={layout.arrow.to[0]} y2={layout.arrow.to[1]} color={theme.colors.muted} lineWidth={1.5} head />
    <TextStack text={layout.outlet.text} x={layout.outlet.x} y={layout.outlet.y} anchor="start" colors={[theme.colors.strong, theme.colors.strong]} />
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
