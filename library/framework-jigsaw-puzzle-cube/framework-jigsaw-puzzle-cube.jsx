import React from "react";
import {
  Connector, LegendItem, Marker, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, intersectParts, isometricProjection,
  measureLegendItem, prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric view in grid pixels: the cube's edges run at 30° and its upright edges keep their length.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitY: 0.5, unitZ: 1 });
// The cube's edge in grid pixels, cut two by two on every face, and how far the contact band reaches past its foot.
const CUBE = Object.freeze({ size: 224, cells: 2, shadowSpread: 8 });
// A jigsaw tab in face-local grid pixels: the half-width of its neck, the radius and center height of its head, the
// fillet into the neck, and the samples around the head.
const TAB = Object.freeze({ neck: 7, radius: 11, rise: 16, fillet: 4.5, samples: 24 });
// A piece's corners round in its own face with this radius, sampled at so many inner points; seams of this width in the
// ground color part neighbouring pieces.
const PIECE = Object.freeze({ corner: 6, cornerSamples: 5, seam: 3 });
// The lit rim along the edges where the top meets the sides.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// The faces in group order: the first group is the top, then the left and right sides.
export const FACES = Object.freeze(["top", "left", "right"]);
// Each face in grid space: its corner, the two axes its cells step along, and its outward normal.
const FACE_FRAMES = Object.freeze({
  top: { origin: [0, 0, CUBE.size], across: [1, 0, 0], up: [0, 1, 0] },
  left: { origin: [0, CUBE.size, 0], across: [1, 0, 0], up: [0, 0, 1] },
  right: { origin: [CUBE.size, 0, 0], across: [0, 1, 0], up: [0, 0, 1] },
});
export const PIECES_PER_FACE = CUBE.cells * CUBE.cells;
// Labels: the text column's widest line, the gaps inside and between labels, and the leader: it runs level from its
// piece to stub px outside the cube's outline, slants across the gutter and meets the label level over its last reach px.
const LABEL = Object.freeze({ text: 200, titleGap: 2, gap: 14, gutter: 56, stub: 10, reach: 12, textGap: 8, halo: 3 });
// The face captions: the top one above the cube, the side ones under their faces, kept inner px apart at the center.
const CAPTION = Object.freeze({ gap: 16, maxWidth: 220, inner: 24 });

const add = (a, b) => a.map((value, axis) => value + b[axis]);
const scale = (a, factor) => a.map((value) => value * factor);
const normalize = (a) => scale(a, 1 / Math.hypot(...a));
const pointKey = (point) => point.map((value) => roundCoordinate(value)).join(",");

// The outline of one edge as [along, offset] pairs between its rounded corners, offset positive away from the piece: a
// tab (1), a socket (-1) or a straight border (0). Tab and socket share the profile, so neighbours lock exactly.
function edgeProfile(length, sign) {
  const ends = [[PIECE.corner, 0], [length - PIECE.corner, 0]];
  if (!sign) return ends;
  const middle = length / 2;
  const fillet = (side) => Array.from({ length: 5 }, (_, index) => {
    const t = index / 4, start = middle + side * (TAB.neck + TAB.fillet), corner = middle + side * TAB.neck;
    return [(1 - t) ** 2 * start + 2 * t * (1 - t) * corner + t * t * corner, sign * t * t * TAB.fillet];
  });
  const opening = Math.asin(TAB.neck / TAB.radius);
  const head = Array.from({ length: TAB.samples + 1 }, (_, index) => {
    const angle = -opening - ((2 * Math.PI - 2 * opening) * index) / TAB.samples;
    return [middle + TAB.radius * Math.sin(angle), sign * (TAB.rise - TAB.radius * Math.cos(angle))];
  });
  return [ends[0], ...fillet(-1), ...head, ...fillet(1).reverse(), ends[1]];
}

// The inner points of the quarter arc rounding a corner, in the corner's own face: from the arriving edge (direction
// arriving) to the leaving one (direction leaving).
function cornerArc(corner, arriving, leaving) {
  const center = add(corner, add(scale(arriving, -PIECE.corner), scale(leaving, PIECE.corner)));
  return Array.from({ length: PIECE.cornerSamples }, (_, index) => {
    const angle = ((index + 1) * Math.PI) / 2 / (PIECE.cornerSamples + 1);
    return add(center, add(scale(arriving, PIECE.corner * Math.sin(angle)), scale(leaving, -PIECE.corner * Math.cos(angle))));
  });
}

// The cells of every visible face in grid space, each with its four corners and edges, in the face's reading order.
function faceCells(project) {
  const step = CUBE.size / CUBE.cells;
  return FACES.flatMap((face) => {
    const { origin, across, up } = FACE_FRAMES[face];
    const cells = Array.from({ length: PIECES_PER_FACE }, (_, index) => {
      const column = index % CUBE.cells, row = Math.floor(index / CUBE.cells);
      const at = (dx, dy) => add(origin, add(scale(across, (column + dx) * step), scale(up, (row + dy) * step)));
      const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
      const center = at(0.5, 0.5);
      const edges = corners.map((from, side) => {
        const to = corners[(side + 1) % 4], middle = scale(add(from, to), 0.5);
        return { from, to, direction: normalize(add(to, scale(from, -1))), outward: normalize(add(middle, scale(center, -1))), key: [pointKey(from), pointKey(to)].sort().join("|") };
      });
      const [x, y] = project(center);
      return { face, corners, edges, anchorX: x, anchorY: y };
    });
    return cells.sort((first, second) => first.anchorY - second.anchorY || first.anchorX - second.anchorX);
  });
}

// Every shared edge gets one tab and one socket: the tab goes to the piece holding fewer tabs so far, alternating on a
// tie, so each piece mixes tabs and sockets. An edge across the cube's fold shares its tab with the neighbouring face.
function lockEdges(cells) {
  const owners = new Map();
  cells.forEach((cell, index) => cell.edges.forEach((edge, side) => owners.set(edge.key, [...(owners.get(edge.key) ?? []), { index, side }])));
  const tabs = cells.map(() => 0);
  let tie = 0;
  const locks = cells.map(() => Array(4).fill(null));
  for (const pair of owners.values()) {
    if (pair.length === 1) {
      locks[pair[0].index][pair[0].side] = { sign: 0 };
      continue;
    }
    const [first, second] = pair;
    const firstTab = tabs[first.index] < tabs[second.index] || (tabs[first.index] === tabs[second.index] && tie++ % 2 === 0);
    const [tab, socket] = firstTab ? [first, second] : [second, first];
    tabs[tab.index]++;
    const across = cells[tab.index].face !== cells[socket.index].face;
    const into = (owner, other) => (across ? scale(cells[other.index].edges[other.side].outward, -1) : cells[owner.index].edges[owner.side].outward);
    locks[tab.index][tab.side] = { sign: 1, into: into(tab, socket) };
    locks[socket.index][socket.side] = { sign: -1, into: into(socket, tab) };
  }
  return locks;
}

// A piece's outline in grid space: each edge's profile laid along it, tabs bending into the neighbouring face where the
// edge is the cube's fold, sockets cut into the piece's own face, with rounded corners between.
function pieceOutline(cell, locks) {
  return cell.edges.flatMap((edge, side) => {
    const lock = locks[side], length = CUBE.size / CUBE.cells;
    const arriving = cell.edges[(side + 3) % 4].direction;
    const profile = edgeProfile(length, lock.sign).map(([along, offset]) => add(add(edge.from, scale(edge.direction, along)), scale(offset > 0 ? lock.into : edge.outward, offset)));
    return [...cornerArc(edge.from, arriving, edge.direction), ...profile];
  });
}

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

export function layoutPuzzleCube({ groups, components }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const quads = boxFaces(project, [0, 0, 0], [CUBE.size, CUBE.size, CUBE.size]);
  const cells = faceCells(project);
  const locks = lockEdges(cells);
  const cube = boundsOf(Object.values(quads).flat());
  const centerX = (cube.left + cube.right) / 2;

  const pieces = cells.map((cell, index) => {
    const outline = withoutRepeats(pieceOutline(cell, locks[index]).map(project));
    const parts = FACES.flatMap((face) => intersectParts(outline, quads[face]).map(([ring]) => ({ face, points: withoutRepeats(ring.map((point) => point.map(roundCoordinate))) })));
    const group = FACES.indexOf(cell.face), slot = index - group * PIECES_PER_FACE;
    const component = components.filter((entry) => entry.group === groups[group].name)[slot];
    return { index, group, component, outline, parts, anchorX: cell.anchorX, anchorY: cell.anchorY };
  });

  const byColumn = [...pieces].sort((first, second) => first.anchorX - second.anchorX || first.anchorY - second.anchorY);
  const sides = [byColumn.slice(0, pieces.length / 2), byColumn.slice(pieces.length / 2)].map((column) => column.sort((first, second) => first.anchorY - second.anchorY));
  const labels = sides.flatMap((column, sideIndex) => {
    const left = sideIndex === 0, out = left ? -1 : 1;
    const measured = column.map((piece) => {
      const title = wrapLines(piece.component.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
      const description = wrapLines(piece.component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
      return { piece, title, description, height: title.height + LABEL.titleGap + description.height };
    });
    const tops = spreadLabels(measured.map((label) => ({ center: label.piece.anchorY, height: label.height })), { top: -Infinity, gap: LABEL.gap });
    return measured.map((label, index) => {
      const { piece } = label, top = tops[index], y = roundCoordinate(top + label.height / 2);
      const edge = left ? cube.left - LABEL.gutter : cube.right + LABEL.gutter;
      const textX = edge + out * LABEL.textGap, textWidth = Math.max(label.title.width, label.description.width);
      const stubX = (left ? cube.left : cube.right) + out * LABEL.stub;
      const leader = [[piece.anchorX, piece.anchorY], [stubX, piece.anchorY], [edge - out * LABEL.reach, y], [edge, y]].map((point) => point.map(roundCoordinate));
      return {
        ...label, leader, anchor: left ? "end" : "start", textX: roundCoordinate(textX), textY: roundCoordinate(top),
        box: { left: left ? textX - textWidth : edge, right: left ? edge : textX + textWidth, top, bottom: top + label.height },
      };
    });
  });

  const shadow = contactShadow(project, [[0, 0], [CUBE.size, 0], [CUBE.size, CUBE.size], [0, CUBE.size]], 0, CUBE.shadowSpread);
  const ground = boundsOf(shadow);
  const captionItems = groups.map((group) => measureLegendItem({ label: group.name }, { maxWidth: CAPTION.maxWidth, wordCap: Infinity, measureText }));
  const footY = Math.max(cube.bottom, ground.bottom) + CAPTION.gap;
  const faceFoot = (face) => boundsOf(quads[face]);
  const captions = captionItems.map((item, group) => {
    const face = FACES[group];
    if (face === "top") return { item, group, x: roundCoordinate(centerX - item.width / 2), y: roundCoordinate(cube.top - CAPTION.gap - item.height) };
    const faceBounds = faceFoot(face), faceCenter = (faceBounds.left + faceBounds.right) / 2;
    const x = face === "left"
      ? Math.min(faceCenter - item.width / 2, centerX - CAPTION.inner / 2 - item.width)
      : Math.max(faceCenter - item.width / 2, centerX + CAPTION.inner / 2);
    return { item, group, x: roundCoordinate(x), y: roundCoordinate(footY) };
  });

  const rim = [[0, CUBE.size, CUBE.size], [CUBE.size, CUBE.size, CUBE.size], [CUBE.size, 0, CUBE.size]].map(project);
  const extent = {
    left: Math.min(ground.left, ...labels.map(({ box }) => box.left), ...captions.map(({ x }) => x)),
    right: Math.max(ground.right, ...labels.map(({ box }) => box.right), ...captions.map(({ x, item }) => x + item.width)),
    top: Math.min(...labels.map(({ box }) => box.top), ...captions.map(({ y }) => y)),
    bottom: Math.max(ground.bottom, ...labels.map(({ box }) => box.bottom), ...captions.map(({ y, item }) => y + item.height)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    pieces, labels, captions, shadow, rim,
  };
}

const outlinePath = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;

export function PuzzleCubeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const groupColors = seriesColors(FACES.length, { palette: options.palette || colors.palette, theme });
  const faceFills = groupColors.map((color) => prismFaceFills(color, theme));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ground = colors.soft;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={ground} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.pieces.flatMap((piece) => piece.parts.map((part, index) => (
        <StyleShape key={`${piece.index}-${index}`} points={part.points} color={faceFills[piece.group][part.face]} treatment={paint} radius={0} light={part.face === "top" ? undefined : "upright"} />
      )))}
      {theme.mode !== "dark" && <polyline points={layout.rim.map((point) => point.join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />}
      {layout.pieces.map((piece) => <path key={piece.index} d={outlinePath(piece.outline)} fill="none" stroke={ground} strokeWidth={PIECE.seam} strokeLinejoin="round" />)}
      {layout.labels.map((label) => <g key={label.piece.index}>
        {label.leader.slice(1).map((point, segment) => {
          const [x1, y1] = label.leader[segment], [x2, y2] = point;
          return x1 === x2 && y1 === y2 ? null : <g key={segment}>
            <Connector x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={LABEL.halo} cap="round" color={ground} />
            <Connector x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />
          </g>;
        })}
        <Marker x={label.leader[0][0]} y={label.leader[0][1]} size="sm" color={groupColors[label.piece.group]} />
        <TextLines textLines={label.title} x={label.textX} y={label.textY} anchor={label.anchor} textColor={colors.strong} />
        <TextLines textLines={label.description} x={label.textX} y={label.textY + label.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>)}
      {layout.captions.map((caption) => <LegendItem key={caption.group} legendItem={caption.item} x={caption.x} y={caption.y} color={groupColors[caption.group]} />)}
    </g>
  </g>;
}
