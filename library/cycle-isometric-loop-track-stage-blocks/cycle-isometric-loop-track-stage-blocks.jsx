import React from "react";
import {
  TYPE_SCALE,
  SOLID_FACE_RADIUS,
  SolidShadow,
  StyleShape,
  StyleSolid,
  TextLines,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  useTheme,
  mixHex,
  evenCeil,
  roundCoordinate,
  boxFaces,
  castShadow,
  contactShadow,
  isometricProjection,
  isometricPaintOrder,
  uprightFaceTransform,
  flatFaceTransform,
} from "svgdiagram-ai/kit";

// A closed raised track on a floor: each stage owns a solid block seated on the track and the run of track that follows
// it to the next stage, which carries the stage's description and a painted arrow toward the next block.
const LOOP = Object.freeze({
  // Widest a stage title wraps to on its block's long face, and how far one long word may widen it.
  titleWidth: 112,
  titleCap: 240,
  // Widest a description wraps to along its track run, and how far one long word may widen it.
  descriptionWidth: 136,
  descriptionCap: 260,
  // Widest the center name wraps to on the floor inside the loop.
  centerWidth: 180,
  centerCap: 240,
  // Height of the raised track band above the floor.
  trackHeight: 16,
  // Thickness of the floor plate and how far it extends past the track on every side.
  floorDepth: 10,
  floorMargin: 18,
  // The arrow painted on each track run: its length along the run, head length, head width and shaft width.
  arrow: Object.freeze({ length: 30, head: 14, width: 20, shaft: 8 }),
  // How far each stage's palette color is mixed toward the card surface for its block, its paler track run and its deeper arrow.
  blockTint: 0.5,
  trackTint: 0.72,
  arrowTint: 0.25,
  // How far the track's contact shadow spreads past it on the floor.
  contactSpread: 6,
});
// Stages per track side (back-right, front-right, front-left, back-left) for each supported stage count; opposite sides
// share a length, so a side with fewer stages gives each a longer run.
const SIDE_STAGES = Object.freeze({ 4: [1, 1, 1, 1], 5: [2, 1, 1, 1], 6: [2, 1, 2, 1] });
const SLOPE = 1 / Math.sqrt(3);
// How far along the floor plane a solid of unit height hides what stands behind it.
const OCCLUSION = Math.sqrt(3) / 2;
// Room around the body for the faces' rounded corners.
const MARGIN = 2;

export function layoutLoopTrack(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    pad = geometry.padding,
    padY = evenCeil(pad * 0.6),
    gap = evenCeil(pad / 2),
    stages = p.stages.map((stage) => ({
      title: wrapLines(stage.title, { style: text.title, maxWidth: LOOP.titleWidth, wordCap: LOOP.titleCap * Math.max(1, text.title.size / TYPE_SCALE.title.size), measureText }),
      description: wrapLines(stage.description, { style: text.description, maxWidth: LOOP.descriptionWidth, wordCap: LOOP.descriptionCap, measureText }),
    })),
    center = p.center && wrapLines(p.center, { style: text.title, maxWidth: LOOP.centerWidth, wordCap: LOOP.centerCap * Math.max(1, text.title.size / TYPE_SCALE.title.size), measureText }),
    blockLength = evenCeil(Math.max(...stages.map((stage) => stage.title.width)) + pad * 2),
    blockHeight = evenCeil(Math.max(...stages.map((stage) => stage.title.height)) + padY * 2),
    trackWidth = evenCeil(Math.max(...stages.map((stage) => stage.description.height)) + padY * 2),
    blockShadow = evenCeil(blockHeight * OCCLUSION) + gap,
    frontShadow = evenCeil((LOOP.trackHeight + blockHeight) * OCCLUSION) + gap,
    run = blockLength + gap * 2 + blockShadow + Math.max(...stages.map((stage) => stage.description.width)) + LOOP.arrow.length,
    counts = SIDE_STAGES[stages.length],
    centerRoom = (extent) => (center ? extent + trackWidth * 2 + gap + frontShadow : 0),
    across = evenCeil(Math.max(Math.max(counts[0], counts[2]) * run + trackWidth, centerRoom(center?.width))),
    along = evenCeil(Math.max(Math.max(counts[1], counts[3]) * run + trackWidth, centerRoom(center?.height))),
    sides = [
      { origin: [0, 0], flow: [1, 0], cross: [0, 1], length: across - trackWidth },
      { origin: [across - trackWidth, 0], flow: [0, 1], cross: [1, 0], length: along - trackWidth },
      { origin: [across, along - trackWidth], flow: [-1, 0], cross: [0, 1], length: across - trackWidth },
      { origin: [0, along], flow: [0, -1], cross: [1, 0], length: along - trackWidth },
    ],
    placed = sides.flatMap((side, sideIndex) =>
      Array.from({ length: counts[sideIndex] }, (_, slot) => ({ side, start: (slot * side.length) / counts[sideIndex], run: side.length / counts[sideIndex] })),
    ),
    floor = { kind: "floor", at: [-LOOP.floorMargin, -LOOP.floorMargin, -LOOP.floorDepth], size: [across + LOOP.floorMargin * 2, along + LOOP.floorMargin * 2, LOOP.floorDepth] },
    boxes = [
      floor,
      ...placed.flatMap(({ side, start, run: length }, index) => [
        { kind: "track", index, ...footprint(side, start, start + length, trackWidth), z: [0, LOOP.trackHeight] },
        { kind: "block", index, ...footprint(side, start, start + blockLength, trackWidth), z: [LOOP.trackHeight, blockHeight] },
      ]).map(({ z, at, size, ...box }) => ({ ...box, at: [...at, z[0]], size: [...size, z[1]] })),
    ],
    unit = { unitX: 1, unitY: SLOPE, unitZ: 1 },
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    points = boxes.flatMap((box) => Object.values(boxFaces(draft, box.at, box.size)).flat()),
    minX = Math.min(...points.map(([x]) => x)),
    minY = Math.min(...points.map(([, y]) => y)),
    maxX = Math.max(...points.map(([x]) => x)),
    maxY = Math.max(...points.map(([, y]) => y)),
    project = isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit }),
    frame = { project, stages, placed, trackWidth, blockLength, blockHeight, gap, blockShadow };
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    geometry,
    count: stages.length,
    shadows: sides.flatMap((side) => {
      const { at: [u, v], size: [du, dv] } = footprint(side, 0, side.length, trackWidth),
        base = [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];
      return [
        { kind: "cast", points: castShadow(project, base, 0, LOOP.trackHeight) },
        { kind: "contact", points: contactShadow(project, base, 0, LOOP.contactSpread) },
      ];
    }),
    solids: isometricPaintOrder(boxes).map((box) => ({
      kind: box.kind,
      index: box.index,
      faces: boxFaces(project, box.at, box.size),
      ...(box.kind === "track" && placeRun(frame, box.index)),
      ...(box.kind === "block" && placeTitle(frame, box)),
      ...(box.kind === "floor" &&
        center && {
          center: {
            textLines: center,
            x: 0,
            anchor: "middle",
            transform: flatFaceTransform(project, [
              (trackWidth + gap + across - trackWidth - frontShadow) / 2,
              (trackWidth + gap + along - trackWidth - frontShadow - center.height) / 2,
              0,
            ], [1, 0], [0, 1]),
          },
        }),
    })),
  };
}

// A point on a track side: `along` from the side's start in the direction of the cycle, `cross` from its first edge.
function sidePoint({ origin, flow, cross }, along, across) {
  return [origin[0] + along * flow[0] + across * cross[0], origin[1] + along * flow[1] + across * cross[1]];
}

// The [u, v] box a stretch of a track side covers across the track's full width.
function footprint(side, from, to, width) {
  const [u0, v0] = sidePoint(side, from, 0),
    [u1, v1] = sidePoint(side, to, width);
  return { at: [Math.min(u0, u1), Math.min(v0, v1)], size: [Math.abs(u1 - u0), Math.abs(v1 - v0)] };
}

// Sides running toward the viewer end behind the next block, which hides the run's end; the others start behind their own.
// Text on a run reads down-right along u or up-right against v, whichever way the cycle flows there.
const runsTowardViewer = (side) => side.flow[0] + side.flow[1] > 0;

// A stage's track run: its description centered on the open stretch, then an arrow pointing on to the next block.
function placeRun({ project, stages, placed, trackWidth, blockLength, gap, blockShadow }, index) {
  const { side, start, run } = placed[index],
    description = stages[index].description,
    towardViewer = runsTowardViewer(side),
    open = start + blockLength + (towardViewer ? gap : blockShadow),
    arrowEnd = start + run - (towardViewer ? blockShadow : gap),
    arrowStart = arrowEnd - LOOP.arrow.length,
    textMiddle = (open + arrowStart - gap) / 2,
    middle = trackWidth / 2,
    { head, width, shaft } = LOOP.arrow,
    arrow = [
      [arrowStart, middle - shaft / 2],
      [arrowEnd - head, middle - shaft / 2],
      [arrowEnd - head, middle - width / 2],
      [arrowEnd, middle],
      [arrowEnd - head, middle + width / 2],
      [arrowEnd - head, middle + shaft / 2],
      [arrowStart, middle + shaft / 2],
    ].map(([along, across]) => project([...sidePoint(side, along, across), LOOP.trackHeight])),
    readingDirection = side.flow[0] !== 0 ? [1, 0] : [0, -1];
  return {
    arrow,
    description: {
      textLines: description,
      x: roundCoordinate(-description.width / 2),
      anchor: "start",
      transform: flatFaceTransform(project, [...sidePoint(side, textMiddle, (trackWidth - description.height) / 2), LOOP.trackHeight], readingDirection, side.cross),
    },
  };
}

// A stage block's title on its long face, the upright face running along its own track side.
function placeTitle({ project, stages, placed, blockLength, blockHeight }, box) {
  const { side } = placed[box.index],
    [u0, v0, z0] = box.at,
    [du, dv, dz] = box.size,
    top = z0 + dz,
    alongU = side.flow[0] !== 0,
    title = stages[box.index].title;
  return {
    titleFace: alongU ? "left" : "right",
    title: {
      textLines: title,
      x: roundCoordinate(blockLength / 2),
      y: roundCoordinate((blockHeight - title.height) / 2),
      transform: alongU ? uprightFaceTransform(project, [u0, v0 + dv, top], [1, 0]) : uprightFaceTransform(project, [u0 + du, v0 + dv, top], [0, -1]),
    },
  };
}

export function LoopTrackBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.count, { colors: "palette", palette: options.palette || theme.colors.palette }),
    bases = {
      floor: [theme.colors.edge],
      block: colors.map((color) => mixHex(color, theme.colors.surface, LOOP.blockTint)),
      track: colors.map((color) => mixHex(color, theme.colors.surface, LOOP.trackTint)),
    },
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    faceText = ({ transform, textLines, x, y = 0, anchor }) => (
      <g transform={transform}>
        <TextLines textLines={textLines} x={x} y={y} anchor={anchor} />
      </g>
    ),
    labelsOf = (solid) => {
      if (solid.kind === "block") return { [solid.titleFace]: faceText({ ...solid.title, anchor: "middle" }) };
      const flat = solid.description || solid.center;
      return flat ? { top: faceText(flat) } : {};
    };
  return (
    <g>
      {layout.solids.map((solid, index) => (
        <g key={index}>
          <StyleSolid faces={solid.faces} color={bases[solid.kind][solid.index ?? 0]} treatment={paint} labels={labelsOf(solid)} />
          {solid.kind === "floor" && layout.shadows.map((shadow, shadowIndex) => <SolidShadow key={shadowIndex} kind={shadow.kind} points={shadow.points} />)}
          {solid.arrow && <StyleShape points={solid.arrow} color={mixHex(colors[solid.index], theme.colors.surface, LOOP.arrowTint)} treatment={paint} radius={SOLID_FACE_RADIUS} />}
        </g>
      ))}
    </g>
  );
}
