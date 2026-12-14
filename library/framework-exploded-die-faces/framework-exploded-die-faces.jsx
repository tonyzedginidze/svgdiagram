import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Icon, LINE_WIDTHS, Marker, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, castShadow, contactShadow,
  evenCeil, flatFaceTransform, isometricProjection, markerExtent, measureBadgeLabel, mixHex, prismFaceFills, roundCoordinate, seriesColors, spreadLabels,
  styleGeometry, styleText, textOn, uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric view: one grid unit runs unitX across the page per unit of u or v, and one unit of height unitZ up.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
// The die is size grid units on each edge. Each visible face is a slab thickness deep with corners rounded by radius
// (sampled cornerSteps times, so the 45° split between two shades falls on a sample), pulled gap units out from the core
// along its own normal. The core is inset on every side, so its corners stay behind the rounded slabs, and shows only
// through the seams between them.
const DIE = Object.freeze({ size: 180, thickness: 18, gap: 22, radius: 30, cornerSteps: 6, coreInset: 14, pastel: 0.06, shadowSpread: 8 });
// What a face carries, in face-local units: its icon, centered iconY of the way down, and as many pips as its number in a
// row pipY of the way down, pipRadius each, pipGap apart.
const FACE = Object.freeze({ icon: 60, iconY: 0.42, pipY: 0.77, pipRadius: 6, pipGap: 9 });
// Where each face's leader starts, as shares of the face: near the edge that faces its entry, clear of the icon and pips.
const ANCHOR = Object.freeze({ edge: 0.13, top: 0.14 });
// Leaders run gap px from the die to the numbered entries; entry text sits textGap from its number, entries entryGap apart.
const LEADER = Object.freeze({ gap: 44, marker: "sm", badge: "sm", textGap: 12, entryGap: 20 });
const ENTRY = Object.freeze({ text: 220, wordCap: 260, titleGap: 2 });

// The three faces a viewer above the +u, +v corner sees, in pillar order: the top first, then the face toward the lower
// left, then the face toward the lower right. Each maps face-plane [a, b] and outward depth w to grid [u, v, z]; b runs
// up the face on the upright ones. `side` is where its entry sits.
const FACES = Object.freeze([
  { facing: "top", side: "left", toGrid: ([a, b, w]) => [a, b, w] },
  { facing: "left", side: "left", toGrid: ([a, b, w]) => [a, w, b] },
  { facing: "right", side: "right", toGrid: ([a, b, w]) => [w, a, b] },
]);
const FACING_BY_AXIS = Object.freeze(["right", "left", "top"]);

// A rounded square in the face plane, counter-clockwise, its corners sampled on whole steps.
function roundedSquare(size, radius) {
  const corners = [[size - radius, radius, -90], [size - radius, size - radius, 0], [radius, size - radius, 90], [radius, radius, 180]];
  return corners.flatMap(([a, b, start]) => Array.from({ length: DIE.cornerSteps + 1 }, (_, step) => {
    const angle = ((start + (90 * step) / DIE.cornerSteps) * Math.PI) / 180;
    return [a + radius * Math.cos(angle), b + radius * Math.sin(angle)];
  }));
}

// One face slab's visible faces for StyleSolid: its outer cap, and the runs of its rounded rim that turn toward the
// viewer, each run shaded as the box face its outward normal leans toward most. The run leaning up becomes the top on an
// upright slab, so every slab has exactly one top.
function slabFaces(project, face, depth, view) {
  const outline = roundedSquare(DIE.size, DIE.radius), outer = depth + DIE.thickness;
  const at = ([a, b], w) => project(face.toGrid([a, b, w]));
  const edges = outline.map(([a, b], index) => {
    const [nextA, nextB] = outline[(index + 1) % outline.length];
    const normal = face.toGrid([nextB - b, a - nextA, 0]);
    const visible = normal.reduce((sum, component, axis) => sum + component * view[axis], 0) > 0;
    const axis = normal.indexOf(Math.max(...normal));
    return { index, facing: visible ? FACING_BY_AXIS[axis] : null };
  });
  const start = edges.findIndex((edge) => !edge.facing);
  const runs = [];
  edges.slice(start).concat(edges.slice(0, start)).forEach((edge) => {
    const last = runs.at(-1);
    if (!edge.facing) return runs.push(null);
    if (last && last.facing === edge.facing) last.indices.push(edge.index);
    else runs.push({ facing: edge.facing, indices: [edge.index] });
  });
  const rims = runs.filter(Boolean).map(({ facing, indices }) => {
    const corners = [...indices, (indices.at(-1) + 1) % outline.length].map((index) => outline[index]);
    return { facing, points: [...corners.map((point) => at(point, outer)), ...[...corners].reverse().map((point) => at(point, depth))] };
  });
  const cap = { facing: face.facing, points: outline.map((point) => at(point, outer)) };
  const all = [cap, ...rims];
  return { top: all.find((part) => part.facing === "top").points, sides: all.filter((part) => part.facing !== "top") };
}

function dieGeometry(project, view) {
  const depth = DIE.size + DIE.gap, outer = depth + DIE.thickness, core = DIE.size - DIE.coreInset * 2;
  const slabs = FACES.map((face) => slabFaces(project, face, depth, view));
  const faceWidth = DIE.size * VIEW.unitX, faceHeight = DIE.size * VIEW.unitZ;
  const content = [
    { transform: flatFaceTransform(project, [0, 0, outer], [1, 0], [0, 1]), width: DIE.size, height: DIE.size },
    { transform: uprightFaceTransform(project, [0, outer, DIE.size], [1, 0]), width: faceWidth, height: faceHeight },
    { transform: uprightFaceTransform(project, [outer, DIE.size, DIE.size], [0, -1]), width: faceWidth, height: faceHeight },
  ];
  const anchors = [
    project([DIE.size * ANCHOR.top, DIE.size * (1 - ANCHOR.top), outer]),
    project([DIE.size * ANCHOR.edge, outer, DIE.size / 2]),
    project([outer, DIE.size * ANCHOR.edge, DIE.size / 2]),
  ];
  const footprint = [[0, 0], [outer, 0], [outer, DIE.size], [DIE.size, outer], [0, outer]];
  return {
    core: boxFaces(project, [DIE.coreInset, DIE.coreInset, DIE.coreInset], [core, core, core]), slabs, content, anchors,
    shadows: { cast: castShadow(project, footprint, 0, outer), contact: contactShadow(project, footprint, 0, DIE.shadowSpread) },
  };
}

function diePoints(die) {
  return [
    ...Object.values(die.core).flat(), ...die.slabs.flatMap((slab) => [slab.top, ...slab.sides.map((side) => side.points)].flat()),
    ...die.shadows.cast, ...die.shadows.contact,
  ];
}

export function layoutExplodedDie({ pillars }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitZ: VIEW.unitZ });
  const unitY = VIEW.unitX / Math.sqrt(3), view = [1, 1, (2 * unitY) / VIEW.unitZ];
  const die = dieGeometry(project, view);
  const points = diePoints(die);
  const dieLeft = Math.min(...points.map(([x]) => x)), dieRight = Math.max(...points.map(([x]) => x));
  const dieTop = Math.min(...points.map(([, y]) => y)), dieBottom = Math.max(...points.map(([, y]) => y));

  const badgeSize = BADGE_SIZES[LEADER.badge].badgeSize, markerReach = markerExtent(LEADER.marker);
  const entries = pillars.map((pillar, index) => {
    const title = wrapLines(pillar.title, { style: style.title, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    return {
      index, pillar, side: FACES[index].side, anchor: die.anchors[index], title, description,
      number: measureBadgeLabel(String(index + 1), { size: LEADER.badge, measureText }),
      textWidth: Math.max(title.width, description.width), height: title.height + ENTRY.titleGap + description.height,
    };
  });
  const tops = new Map();
  ["left", "right"].forEach((side) => {
    const column = entries.filter((entry) => entry.side === side);
    spreadLabels(column.map((entry) => ({ center: entry.anchor[1], height: entry.height })), { top: dieTop, gap: LEADER.entryGap })
      .forEach((top, index) => tops.set(column[index].index, top));
  });
  const rows = entries.map((entry) => {
    const top = tops.get(entry.index), centerY = top + entry.height / 2, left = entry.side === "left";
    const badgeX = left ? dieLeft - LEADER.gap - badgeSize : dieRight + LEADER.gap;
    const textX = left ? badgeX - LEADER.textGap : badgeX + badgeSize + LEADER.textGap;
    const [anchorX, anchorY] = entry.anchor;
    return {
      ...entry, badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(centerY - badgeSize / 2), textX: roundCoordinate(textX), textY: roundCoordinate(top),
      textAnchor: left ? "end" : "start",
      textLeft: left ? textX - entry.textWidth : textX, textRight: left ? textX : textX + entry.textWidth,
      leader: left
        ? { x1: roundCoordinate(badgeX + badgeSize), y1: roundCoordinate(centerY), x2: roundCoordinate(anchorX - markerReach), y2: anchorY }
        : { x1: roundCoordinate(anchorX + markerReach), y1: anchorY, x2: roundCoordinate(badgeX), y2: roundCoordinate(centerY) },
      marker: entry.anchor,
    };
  });

  const minX = Math.min(dieLeft, ...rows.map((row) => row.textLeft)), maxX = Math.max(dieRight, ...rows.map((row) => row.textRight));
  const minY = Math.min(dieTop, ...rows.map((row) => row.textY)), maxY = Math.max(dieBottom, ...rows.map((row) => row.textY + row.height));
  const shift = [Math.ceil(padding - minX), Math.ceil(padding - minY)];
  return {
    width: evenCeil(maxX + shift[0] + padding), height: evenCeil(maxY + shift[1] + padding), shift, die, rows,
  };
}

function FaceContent({ content, icon, count, ink }) {
  const pipPitch = FACE.pipRadius * 2 + FACE.pipGap, pipsWidth = count * pipPitch - FACE.pipGap;
  const iconX = roundCoordinate((content.width - FACE.icon) / 2), iconY = roundCoordinate(content.height * FACE.iconY - FACE.icon / 2);
  return <g transform={content.transform}>
    <Icon icon={icon} x={iconX} y={iconY} size={FACE.icon} color={ink} />
    {Array.from({ length: count }, (_, index) => (
      <circle key={index} cx={roundCoordinate((content.width - pipsWidth) / 2 + FACE.pipRadius + index * pipPitch)} cy={roundCoordinate(content.height * FACE.pipY)} r={FACE.pipRadius} fill={ink} />
    ))}
  </g>;
}

export function ExplodedDieBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, { die } = layout;
  const fills = seriesColors(FACES.length, { palette: options.palette || colors.palette, theme }).map((color) => mixHex(color, colors.surface, DIE.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <SolidShadow kind="cast" points={die.shadows.cast} />
      <SolidShadow kind="contact" points={die.shadows.contact} />
      <StyleSolid faces={die.core} color={colors.rule} treatment={paint} />
      {die.slabs.map((slab, index) => <g key={index}>
        <StyleSolid faces={slab} color={fills[index]} treatment={paint} />
        <FaceContent content={die.content[index]} icon={layout.rows[index].pillar.icon} count={index + 1} ink={textOn(prismFaceFills(fills[index], theme)[FACES[index].facing])} />
      </g>)}
      {layout.rows.map((row) => <g key={row.index}>
        <Connector {...row.leader} route="curve" orientation="horizontal" color={colors.muted} lineWidth={LINE_WIDTHS.light} />
        <Marker x={row.marker[0]} y={row.marker[1]} size={LEADER.marker} color={fills[row.index]} />
        <Badge label={row.number} size={LEADER.badge} x={row.badgeX} y={row.badgeY} radius="full" color={fills[row.index]} variant="solid" />
        <TextLines textLines={row.title} x={row.textX} y={row.textY} anchor={row.textAnchor} textColor={colors.strong} />
        <TextLines textLines={row.description} x={row.textX} y={row.textY + row.title.height + ENTRY.titleGap} anchor={row.textAnchor} textColor={colors.muted} />
      </g>)}
    </g>
  </g>;
}
