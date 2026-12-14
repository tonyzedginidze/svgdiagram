import React from "react";
import {
  Connector,
  StyleSolid,
  TextFitError,
  TextLines,
  TYPE_SCALE,
  boxFaces,
  evenCeil,
  floorChannelOutline,
  intersectParts,
  isometricPaintOrder,
  isometricProjection,
  mixHex,
  prismFaces,
  segmentBoxRange,
  seriesColors,
  styleGeometry,
  sumAmounts,
  useTheme,
  visibleParts,
  wrapLines,
  styleText,
  PlotAnnotation,
} from "svgdiagram-ai/kit";

const PLAN = Object.freeze({ floorHeight: 4, wallHeight: 18, wallRatio: 0.016, preferredSpan: 620, labelInset: 10, margin: 24, leaderWidth: 1.25 });
const TREATMENT = Object.freeze({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", cardShape: "square" });
const rectangle = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];

function wallStrips(parameters, thickness) {
  const { boundary, groups, edges } = parameters;
  const [left, upper] = groups;
  const entry = edges.find(({ kind }) => kind === "entrance");
  const doors = edges.filter(({ kind }) => kind === "opening").toSorted((a, b) => a.endpoints[1] - b.endpoints[1]);
  const [entryStart, , entryEnd] = entry.endpoints;
  const verticalSpans = [];
  let cursor = 0;
  for (const { endpoints: [, start, , end] } of doors) {
    verticalSpans.push([cursor, start]);
    cursor = end;
  }
  verticalSpans.push([cursor, boundary.height]);
  return [
    { identity: "outer-back", polygon: rectangle(0, 0, boundary.width, thickness) },
    { identity: "outer-front-before-entry", polygon: rectangle(0, boundary.height - thickness, entryStart, thickness) },
    { identity: "outer-front-after-entry", polygon: rectangle(entryEnd, boundary.height - thickness, boundary.width - entryEnd, thickness) },
    { identity: "outer-left", polygon: rectangle(0, 0, thickness, boundary.height) },
    { identity: "outer-right", polygon: rectangle(boundary.width - thickness, 0, thickness, boundary.height) },
    ...verticalSpans.map(([start, end], index) => ({
      identity: `shared-vertical-${index}`,
      polygon: rectangle(left.width - thickness / 2, start, thickness, end - start),
    })),
    { identity: "shared-horizontal", polygon: rectangle(left.width, upper.height - thickness / 2, upper.width, thickness) },
  ];
}

export function layoutVenuePlan(parameters, measureText, options) {
  const textStyle = styleText(options);
  const { boundary, groups, edges } = parameters;
  const roomLabels = groups.map(({ label }) => wrapLines(label, { style: textStyle.title, maxWidth: 150, wordCap: Infinity, measureText }));
  const entrance = edges.find(({ kind }) => kind === "entrance");
  const entranceLabel = wrapLines(entrance.label, { style: TYPE_SCALE.bodyStrong, maxWidth: 150, wordCap: Infinity, measureText });
  const labelUnit = Math.max(...groups.map((group, index) => {
    const label = roomLabels[index];
    return (label.width + Math.sqrt(3) * (label.height + 2 * (PLAN.wallHeight + PLAN.labelInset))) / (2 * Math.min(group.width, group.height));
  }));
  const unit = Math.max(PLAN.preferredSpan / (boundary.width + boundary.height), labelUnit);
  const wallThickness = Math.min(boundary.width, boundary.height) * PLAN.wallRatio;
  const strips = wallStrips(parameters, wallThickness);
  const walls = strips.flatMap((strip, index) => visibleParts(strip.polygon, strips.slice(0, index).map(({ polygon }) => polygon)).map((rings) => {
    if (rings.length !== 1 || rings[0].length !== 4) throw new TextFitError("Shared wall junctions must remain one nonoverlapping rectangular assembly");
    const polygon = rings[0];
    const x = Math.min(...polygon.map(([x]) => x));
    const y = Math.min(...polygon.map(([, y]) => y));
    return {
      identity: strip.identity,
      polygon,
      at: [x, y, PLAN.floorHeight],
      size: [Math.max(...polygon.map(([x]) => x)) - x, Math.max(...polygon.map(([, y]) => y)) - y, PLAN.wallHeight],
    };
  }));
  const orderedWalls = isometricPaintOrder(walls);

  function place(project) {
    const placedWalls = orderedWalls.map((wall) => ({ ...wall, faces: prismFaces(project, wall.polygon, PLAN.floorHeight, PLAN.wallHeight) }));
    const wallFaces = placedWalls.flatMap(({ faces }) => [faces.top, ...faces.sides.map(({ points }) => points)]);
    const rooms = groups.map((group, index) => {
      const faces = boxFaces(project, [group.x, group.y, 0], [group.width, group.height, PLAN.floorHeight]);
      const text = roomLabels[index];
      const center = project([sumAmounts([group.x, group.width / 2]), sumAmounts([group.y, group.height / 2]), PLAN.floorHeight]);
      const label = { text, x: center[0], y: center[1] - text.height / 2, rectangle: rectangle(center[0] - text.width / 2, center[1] - text.height / 2, text.width, text.height) };
      if (visibleParts(label.rectangle, [faces.top]).length) throw new TextFitError("Every complete upright room label must be owned by its actual floor face");
      if (wallFaces.some((wall) => intersectParts(label.rectangle, wall).length)) throw new TextFitError("A cutaway wall hides a complete room caption");
      return { ...group, index, faces, label };
    });
    for (const room of rooms) {
      for (const other of rooms) {
        if (room === other) continue;
        if (intersectParts(room.label.rectangle, other.label.rectangle).length) throw new TextFitError("Room labels must remain separate");
        if ([other.faces.top, other.faces.left, other.faces.right].some((face) => intersectParts(room.label.rectangle, face).length)) throw new TextFitError("A neighboring room hides a complete caption");
      }
    }

    const [entryStart, , entryEnd] = entrance.endpoints;
    const centerX = (entryStart + entryEnd) / 2;
    const outward = (entranceLabel.width + Math.sqrt(3) * entranceLabel.height) / (4 * unit) + 12 / unit;
    const center = project([centerX, boundary.height + outward, PLAN.floorHeight]);
    const labelRectangle = rectangle(center[0] - entranceLabel.width / 2, center[1] - entranceLabel.height / 2, entranceLabel.width, entranceLabel.height);
    const anchor = project([centerX, boundary.height, PLAN.floorHeight]);
    const range = segmentBoxRange(anchor, center, { x: labelRectangle[0][0] - 5, y: labelRectangle[0][1] - 5, width: entranceLabel.width + 10, height: entranceLabel.height + 10 });
    if (!range) throw new TextFitError("Entrance leader must attach outside its complete caption");
    const stop = anchor.map((value, axis) => value + (center[axis] - value) * range[0]);
    const leader = [anchor, stop];
    const stroke = floorChannelOutline(leader, PLAN.leaderWidth);
    const allFaces = [...wallFaces, ...rooms.flatMap(({ faces }) => [faces.top, faces.left, faces.right])];
    if (allFaces.some((face) => intersectParts(labelRectangle, face).length)) throw new TextFitError("The complete entrance label must remain outside every venue face");
    if (wallFaces.some((face) => intersectParts(stroke, face).length)) throw new TextFitError("The entrance leader must pass through its actual wall opening");
    return { rooms, walls: placedWalls, entrance: { label: entranceLabel, x: center[0], y: center[1] - entranceLabel.height / 2, rectangle: labelRectangle, leader } };
  }

  const sketch = place(isometricProjection({ x: 0, y: 0, unitX: unit, unitZ: 1 }));
  const points = [...sketch.rooms.flatMap(({ faces }) => [faces.top, faces.left, faces.right].flat()), ...sketch.walls.flatMap(({ faces }) => [faces.top, ...faces.sides.map(({ points }) => points)].flat()), ...sketch.entrance.rectangle, ...sketch.entrance.leader];
  const left = Math.min(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y));
  const width = evenCeil(Math.max(...points.map(([x]) => x)) - left + 2 * PLAN.margin);
  const height = evenCeil(Math.max(...points.map(([, y]) => y)) - top + 2 * PLAN.margin);
  if (width > 1000 || height > 600) throw new TextFitError("These supplied venue proportions cannot hold the complete labels in a compact preview");
  return { ...place(isometricProjection({ x: PLAN.margin - left, y: PLAN.margin - top, unitX: unit, unitZ: 1 })), width, height, unit, wallThickness, floorHeight: PLAN.floorHeight, wallHeight: PLAN.wallHeight };
}

export function VenuePlanBody({ layout, options }) {
  const theme = useTheme();
  const treatment = styleGeometry(TREATMENT);
  const colors = seriesColors(layout.rooms.length, { palette: options.palette ?? theme.colors.palette, theme });
  const wallColor = mixHex(theme.colors.muted, theme.colors.surface, 0.6);
  return <g>
    {layout.rooms.map((room) => (
      <StyleSolid
        key={room.id}
        faces={room.faces}
        color={mixHex(colors[room.index], theme.colors.surface, 0.7)}
        treatment={treatment}
        labels={{ top: <TextLines textLines={room.label.text} x={room.label.x} y={room.label.y} anchor="middle" /> }}
      />
    ))}
    {layout.walls.map((wall, index) => (
      <StyleSolid key={`${wall.identity}-${index}`} faces={wall.faces} color={wallColor} treatment={treatment} />
    ))}
    <Connector
      x1={layout.entrance.leader[0][0]}
      y1={layout.entrance.leader[0][1]}
      x2={layout.entrance.leader[1][0]}
      y2={layout.entrance.leader[1][1]}
      color={theme.colors.muted}
      lineWidth={PLAN.leaderWidth}
    />
    <PlotAnnotation x={(layout.entrance.x) - layout.entrance.label.width / 2} y={layout.entrance.y} width={layout.entrance.label.width} height={layout.entrance.label.height}><TextLines textLines={layout.entrance.label} x={layout.entrance.x} y={layout.entrance.y} anchor="middle" /></PlotAnnotation>
  </g>;
}
