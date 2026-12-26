import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, isometricPaintOrder,
  isometricProjection, roundCoordinate, scopedId, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid unit across the floor; a unit of height spans as many page px as a floor edge, so cubes are cubes.
const VIEW = Object.freeze({ unitX: 12 });
const UNIT_Z = (VIEW.unitX * 2) / Math.sqrt(3);
// Every cluster fills the same cubic envelope, edge grid units on a side.
const ENVELOPE = Object.freeze({ edge: 6 });
// Share of a cell left open between neighbouring cubes, from the first cluster to the last one of several cubes.
const GAP = Object.freeze({ widest: 0.44, tightest: 0.08 });
// Contact shadows spread this many grid units around each cube on the floor.
const SHADOW = Object.freeze({ contact: 0.12 });
// Arrows leave clear px to either envelope and need at least span px between envelopes; their difference sits labelGap above.
const ARROW = Object.freeze({ clear: 12, span: 76, labelGap: 4 });
// Stage text wraps at width px (wordCap for one long word), columns keep columnGap apart and sit gap px below the
// lowest cluster; lineGap separates heading, count and description, unitGap the number from its unit.
const LABEL = Object.freeze({ width: 176, wordCap: 210, columnGap: 22, gap: 18, lineGap: 3, unitGap: 4 });
// The note sits gap px below the tallest stage text.
const NOTE = Object.freeze({ gap: 18 });

const projectionAt = (x, y) => isometricProjection({ x, y, unitX: VIEW.unitX, unitZ: UNIT_Z });
const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// The most cube-like block of cells holding count cubes: no side longer than the smallest cube that holds them, then
// the most even sides, the fewest empty cells and the widest floor.
function clusterShape(count) {
  let side = Math.round(Math.cbrt(count));
  if (side ** 3 < count) side += 1;
  const shapes = [];
  for (let columns = 1; columns <= side; columns++) {
    for (let rows = 1; rows <= columns; rows++) {
      const layers = Math.ceil(count / (columns * rows));
      if (layers <= side) shapes.push({ side, columns, rows, layers });
    }
  }
  const score = ({ columns, rows, layers }) => [Math.max(columns, rows, layers) - Math.min(columns, rows, layers), columns * rows * layers - count, -columns * rows];
  return shapes.sort((a, b) => {
    const [sa, sb] = [score(a), score(b)];
    return sa[0] - sb[0] || sa[1] - sb[1] || sa[2] - sb[2];
  })[0];
}

// Gaps narrow evenly from the first cluster to the last; a single cube fills the envelope.
const gapAt = (index, total, count) => (count === 1 ? 0 : GAP.widest + ((GAP.tightest - GAP.widest) * index) / (total - 1));

// A cluster's cubes in grid units, centered in the envelope: full layers from the floor up, the top layer filled from
// the back so its open cells face the viewer.
function buildCluster(count, gap) {
  const shape = clusterShape(count), cell = ENVELOPE.edge / shape.side, edge = cell * (1 - gap), inset = (cell * gap) / 2;
  const u0 = (ENVELOPE.edge - shape.columns * cell) / 2, v0 = (ENVELOPE.edge - shape.rows * cell) / 2;
  const boxes = Array.from({ length: count }, (_, index) => {
    const layer = Math.floor(index / (shape.columns * shape.rows)), slot = index % (shape.columns * shape.rows);
    const row = Math.floor(slot / shape.columns), column = slot % shape.columns;
    return { at: [u0 + column * cell + inset, v0 + row * cell + inset, layer * cell], size: [edge, edge, edge] };
  });
  const footprint = [[u0 + inset, v0 + inset], [u0 + shape.columns * cell - inset, v0 + inset], [u0 + shape.columns * cell - inset, v0 + shape.rows * cell - inset], [u0 + inset, v0 + shape.rows * cell - inset]];
  return { edge, boxes, footprint, height: Math.max(...boxes.map((box) => box.at[2] + edge)) };
}

function projectCluster(cluster, project) {
  const prototype = projectionAt(0, 0);
  const cubes = isometricPaintOrder([...cluster.boxes]).map((box) => ({ at: project(box.at), faces: boxFaces(project, box.at, box.size) }));
  const floorCubes = cluster.boxes.filter((box) => box.at[2] === 0);
  const contact = unionParts(floorCubes.map(({ at, size }) => contactShadow(prototype, [[at[0], at[1]], [at[0] + size[0], at[1]], [at[0] + size[0], at[1] + size[1]], [at[0], at[1] + size[1]]], 0, SHADOW.contact)))
    .map((rings) => rings[0]);
  const origin = project([0, 0, 0]);
  const shadows = { cast: castShadow(project, cluster.footprint, 0, cluster.height), contact: contact.map((ring) => ring.map(([x, y]) => [roundCoordinate(x + origin[0]), roundCoordinate(y + origin[1])])) };
  const envelope = boxFaces(project, [0, 0, 0], [ENVELOPE.edge, ENVELOPE.edge, ENVELOPE.edge]);
  const extent = extentOf([...cubes.flatMap((cube) => facePoints(cube.faces)), ...shadows.cast, ...shadows.contact.flat(), ...facePoints(envelope)]);
  return { cubes, shadows, extent, prototype: boxFaces(prototype, [0, 0, 0], [cluster.edge, cluster.edge, cluster.edge]), middle: project([ENVELOPE.edge / 2, ENVELOPE.edge / 2, ENVELOPE.edge / 2])[1] };
}

function measureStage(stage, unit, format, style, measureText) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const heading = wrap(stage.label, style.title), value = wrap(format(stage.count), TYPE_SCALE.bodyStrong), units = wrap(unit, TYPE_SCALE.body);
  const description = wrap(stage.description, TYPE_SCALE.small);
  const countTop = heading.height + LABEL.lineGap, countHeight = Math.max(value.height, units.height);
  return {
    heading, value, units, description, countTop, countWidth: value.width + LABEL.unitGap + units.width,
    descriptionTop: countTop + countHeight + LABEL.lineGap, height: countTop + countHeight + LABEL.lineGap + description.height,
    width: Math.ceil(Math.max(heading.width, value.width + LABEL.unitGap + units.width, description.width)),
  };
}

export function layoutConsolidatingClusters(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { unit, stages } = parameters;
  const format = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language);
  const clusters = stages.map((stage, index) => buildCluster(stage.count, gapAt(index, stages.length, stage.count)));
  const { first: unitFirst, text: unitText } = localize.countedUnit(unit, { includesOne: true });
  const texts = stages.map((stage) => measureStage(stage, unitText, format, style, measureText));
  const reach = ENVELOPE.edge * VIEW.unitX, column = Math.max(LABEL.width, ...texts.map((text) => text.width));
  const differences = stages.slice(1).map((stage, index) => wrapLines(`-${format(stages[index].count - stage.count)}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }));
  const pitch = Math.max(reach * 2 + ARROW.span, column + LABEL.columnGap, ...differences.map((lines) => reach * 2 + ARROW.clear * 2 + lines.width + ARROW.clear * 2));

  const draft = clusters.map((cluster, index) => projectCluster(cluster, projectionAt(index * pitch, 0)));
  const sceneLeft = Math.min(...draft.map((solids) => solids.extent.minX), -column / 2), sceneTop = Math.min(...draft.map((solids) => solids.extent.minY));
  const x0 = padding - sceneLeft, y0 = padding - sceneTop;
  const solids = clusters.map((cluster, index) => projectCluster(cluster, projectionAt(x0 + index * pitch, y0)));
  const centers = stages.map((_, index) => roundCoordinate(x0 + index * pitch));
  const labelTop = Math.max(...solids.map((cluster) => cluster.extent.maxY)) + LABEL.gap;
  const labels = texts.map((text, index) => ({ ...text, center: centers[index], top: labelTop }));
  const arrowY = roundCoordinate(solids[0].middle);
  const arrows = differences.map((lines, index) => {
    const x1 = centers[index] + reach + ARROW.clear, x2 = centers[index + 1] - reach - ARROW.clear;
    return { x1, x2, y: arrowY, lines, labelX: roundCoordinate((x1 + x2) / 2), labelY: roundCoordinate(arrowY - ARROW.labelGap - lines.height) };
  });

  const textBottom = labelTop + Math.max(...texts.map((text) => text.height));
  const right = Math.max(...solids.map((cluster) => cluster.extent.maxX), ...labels.map((label) => label.center + column / 2));
  const note = wrapLines(localize("Each cube is one of the {0} counted. Gaps between cubes are schematic and close stage by stage.", [unit]), {
    style: TYPE_SCALE.small, maxWidth: right - padding, wordCap: Infinity, measureText,
  });
  const noteTop = textBottom + NOTE.gap;
  return {
    width: evenCeil(right + padding), height: evenCeil(noteTop + note.height + padding),
    solids, labels, unitFirst, arrows, note: { lines: note, x: padding, y: roundCoordinate(noteTop) },
  };
}

export function ConsolidatingClustersBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const order = layout.unitFirst ? ["units", "value"] : ["value", "units"];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const cubeId = (index) => scopedId("consolidating-cube", [accent, ...layout.solids[index].prototype.top.flat(), ...layout.solids[index].prototype.right.flat()]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {layout.solids.map((cluster, index) => <g key={index} id={cubeId(index)}><StyleSolid faces={cluster.prototype} color={accent} treatment={paint} /></g>)}
    </defs>
    {layout.solids.map((cluster, index) => <g key={index}>
      <SolidShadow points={cluster.shadows.cast} kind="cast" />
      {cluster.shadows.contact.map((points, part) => <SolidShadow key={part} points={points} kind="contact" />)}
      {cluster.cubes.map((cube, cubeIndex) => <use key={cubeIndex} href={`#${cubeId(index)}`} x={cube.at[0]} y={cube.at[1]} />)}
    </g>)}
    {layout.arrows.map((arrow, index) => <g key={index}>
      <Connector x1={arrow.x1} y1={arrow.y} x2={arrow.x2} y2={arrow.y} head />
      <TextLines textLines={arrow.lines} x={arrow.labelX} y={arrow.labelY} anchor="middle" textColor={accentShade(accent, theme)} />
    </g>)}
    {layout.labels.map((label, index) => <g key={index}>
      <TextLines textLines={label.heading} x={label.center} y={label.top} anchor="middle" textColor={colors.strong} />
      {order.map((part, i) => <TextLines key={part} textLines={label[part]}
        x={roundCoordinate(label.center - label.countWidth / 2 + (i ? label[order[0]].width + LABEL.unitGap : 0))}
        y={label.top + label.countTop} textColor={part === "value" ? accentShade(accent, theme) : colors.muted} />)}
      <TextLines textLines={label.description} x={label.center} y={label.top + label.descriptionTop} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
