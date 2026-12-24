import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, DASHES, LegendItem, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, evenCeil, extrusionFaces, interiorLabelPoint, intersectParts,
  measureBadgeLabel, measureLegendItem, mixHex, prismFaceFills, roundCoordinate, spreadLabels, styleGeometry, styleText, unionParts, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// Every tier is rowHeight tall; the base is spread times the pyramid's height wide. Cut lines run reach past it.
const PYRAMID = Object.freeze({ rowHeight: 104, spread: 1.5, reach: 4000 });
// A jigsaw tab: a round head (radius head) whose centre stands rise from its cut, joined to the cut by fillets (radius
// fillet), with at least margin of straight cut left on each side; a shorter cut stays straight.
const TAB = Object.freeze({ head: 13, rise: 15, fillet: 5, headSamples: 10, filletSamples: 3, margin: 6 });
// The pyramid is thickness deep; each unit of depth recedes kx px right and ky px up, so its right walls and the floors
// of empty sockets show.
const SLAB = Object.freeze({ thickness: 34, kx: 0.55, ky: 0.42 });
// A pending piece floats gap in front of the face and lift above its socket; its shadow falls drop below it on the face.
const FLOAT = Object.freeze({ gap: 26, lift: 52, drop: 22 });
// Pieces lean pastel toward the surface, pending ones further; seams between pieces are seam px wide.
const PIECE = Object.freeze({ pastel: 0.06, pendingPastel: 0.55, seam: 1.5 });
// Labels: text up to text px wide, titleGap over its description, gap px clear of the drawing, spread apart, their
// leaders stopping lead px short of the text. The key sits keyGap below everything, its items keyItemGap apart.
const LABEL = Object.freeze({ badge: "sm", text: 184, titleGap: 2, gap: 26, lead: 8, spread: 12, keyGap: 24, keyItemGap: 28, keyText: 220 });
// A wall edge belongs to the piece whose projected outline passes within this many px of its middle.
const OWNER_TOLERANCE = 0.1;

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

const translate = (ring, [du, dv]) => ring.map(([u, v]) => [u + du, v + dv]);

// A tab's outline in [along, across] cut coordinates, centred at along 0 and bulging toward +across.
function tabProfile() {
  const { head, rise, fillet } = TAB;
  const reach = Math.sqrt((head + fillet) ** 2 - (rise - fillet) ** 2), tilt = Math.atan2(rise - fillet, reach);
  const arc = (centerX, centerY, radius, from, to, count) => Array.from({ length: count + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / count;
    return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle)];
  });
  return {
    span: reach + fillet,
    points: [
      ...arc(-reach, fillet, fillet, -Math.PI / 2, tilt, TAB.filletSamples),
      ...arc(0, rise, head, Math.PI + tilt, -tilt, TAB.headSamples).slice(1, -1),
      ...arc(reach, fillet, fillet, Math.PI - tilt, 1.5 * Math.PI, TAB.filletSamples),
    ],
  };
}

// The tab's points laid along a straight cut from a toward b, centred at distance middle from a, bulging to side.
function tabAlong(a, b, middle, side, profile) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], across = [-along[1] * side, along[0] * side];
  return profile.points.map(([s, t]) => [a[0] + along[0] * (middle + s) + across[0] * t, a[1] + along[1] * (middle + s) + across[1] * t]);
}

// The pyramid on its front plane ([u, v], v up, apex at the top) cut into counts[row] pieces per tier, apex first. Each
// tier is split into equal widths at its mid-height; every cut long enough carries one tab, so neighbours lock by tab
// and socket. Horizontal tabs next to a slope bulge down, into the wider tier, so they never cross the slope.
function cutPyramid(counts) {
  const rows = counts.length, height = rows * PYRAMID.rowHeight, half = (height * PYRAMID.spread) / 2, { reach } = PYRAMID;
  const triangle = [[-half, 0], [half, 0], [0, height]];
  const profile = tabProfile(), room = 2 * (profile.span + TAB.margin);
  const cuts = counts.map((count, row) => {
    const middle = (half * (row + 0.5)) / rows;
    return Array.from({ length: count - 1 }, (_, index) => roundCoordinate(-middle + (2 * middle * (index + 1)) / count));
  });
  const lineV = (line) => (line === 0 ? reach : line === rows ? -reach : height - line * PYRAMID.rowHeight);
  const lines = Array.from({ length: rows + 1 }, (_, line) => {
    const v = lineV(line), breaks = [...new Set([...(cuts[line - 1] ?? []), ...(cuts[line] ?? [])])].sort((a, b) => a - b);
    const points = [[-reach, v]];
    if (line === 0 || line === rows) points.push(...breaks.map((u) => [u, v]));
    else {
      const across = half * (1 - v / height), stops = [-across, ...breaks, across];
      stops.slice(0, -1).forEach((from, index) => {
        const to = stops[index + 1], edge = index === 0 || index === stops.length - 2;
        if (index > 0) points.push([from, v]);
        if (to - from >= room) points.push(...tabAlong([from, v], [to, v], (to - from) / 2, edge || index % 2 === 0 ? -1 : 1, profile));
      });
    }
    points.push([reach, v]);
    return points;
  });
  const between = (line, from, to) => {
    const at = (u) => {
      const index = line.findIndex(([x, y]) => x === u && y === line[0][1]);
      if (index < 0) throw new Error("A jigsaw cut must meet the line it ends on at a shared point");
      return index;
    };
    return line.slice(at(from), at(to) + 1);
  };
  const rings = counts.flatMap((count, row) => {
    const top = lineV(row), bottom = lineV(row + 1), inside = Math.max(bottom, 0);
    const edges = [-reach, ...cuts[row], reach];
    const verticals = edges.map((u, index) => {
      if (index === 0 || index === edges.length - 1) return [[u, top], [u, bottom]];
      const side = (index + row) % 2 ? 1 : -1;
      return [[u, top], ...tabAlong([u, top], [u, bottom], (top - inside) / 2, side, profile), [u, bottom]];
    });
    return Array.from({ length: count }, (_, index) => {
      const left = edges[index], right = edges[index + 1];
      const cell = [
        ...verticals[index], ...between(lines[row + 1], left, right).slice(1, -1),
        ...[...verticals[index + 1]].reverse(), ...between(lines[row], left, right).reverse().slice(1, -1),
      ];
      const parts = intersectParts(triangle, cell);
      if (parts.length !== 1 || parts[0].length !== 1) throw new Error(`Jigsaw piece ${row}.${index} must be one solid region`);
      return parts[0][0];
    });
  });
  return { triangle, rings: rings.map((ring) => ring.map(([u, v]) => [roundCoordinate(u), roundCoordinate(v)])) };
}

const segmentDistance = ([x, y], [x0, y0], [x1, y1]) => {
  const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy));
};

// One slab of coplanar pieces from z to z + thickness: the walls the viewer sees come from extrusionFaces back to front
// over each joined region, split where they pass from one piece to the next so each takes its owner's color; every top
// paints after every wall, which it always stands in front of, and its light seam doubles as the lit rim.
function slabAt(project, regions, owners, z) {
  const outlines = owners.map(({ index, ring }) => ({ index, outline: ring.map(([u, v]) => project([u, v, z])) }));
  const ownerOf = (a, b) => {
    const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const owner = outlines.find(({ outline }) => outline.some((point, at) => segmentDistance(middle, point, outline[(at + 1) % outline.length]) < OWNER_TOLERANCE));
    if (!owner) throw new Error("A jigsaw wall lies on no piece of its slab");
    return owner.index;
  };
  const splitWall = (side) => {
    if (side.points.length % 2) throw new Error("A jigsaw wall must pair every base point with its top point");
    const half = side.points.length / 2, base = side.points.slice(0, half), top = side.points.slice(half).reverse();
    const walls = [];
    base.slice(0, -1).forEach((point, index) => {
      const owner = ownerOf(point, base[index + 1]), last = walls.at(-1);
      if (last && last.owner === owner && last.to === index) last.to = index + 1;
      else walls.push({ owner, facing: side.facing, from: index, to: index + 1 });
    });
    return walls.map(({ owner, facing, from, to }) => ({ owner, facing, points: [...base.slice(from, to + 1), ...top.slice(from, to + 1).reverse()] }));
  };
  const walls = regions.flatMap((rings) => extrusionFaces(project, rings, z, SLAB.thickness).sides.flatMap(splitWall));
  const tops = owners.map(({ index, ring }) => ({ index, points: ring.map(([u, v]) => project([u, v, z + SLAB.thickness])), sides: walls.filter((wall) => wall.owner === index) }));
  return { walls, tops };
}

// The front plane faces the viewer; depth recedes up and to the right, so z = thickness is the front.
const project = ([u, v, z]) => [roundCoordinate(u + (SLAB.thickness - z) * SLAB.kx), roundCoordinate(-v - (SLAB.thickness - z) * SLAB.ky)];

function sceneOf(components) {
  const counts = [];
  components.forEach((component) => { counts[component.row] = (counts[component.row] ?? 0) + 1; });
  const { triangle, rings } = cutPyramid(counts);
  const pieces = rings.map((ring, index) => ({ ring, placed: components[index].placed }));
  const pending = pieces.flatMap((piece, index) => (piece.placed ? [] : [{ index, ring: piece.ring }]));
  const regions = pending.length ? visibleParts(triangle, pending.map(({ ring }) => ring)) : [[triangle]];
  const placed = pieces.flatMap((piece, index) => (piece.placed ? [{ index, ring: piece.ring }] : []));
  const front = SLAB.thickness, lifted = pending.map(({ index, ring }) => ({ index, ring: translate(ring, [0, FLOAT.lift]) }));
  const standing = slabAt(project, regions, placed, 0);
  const floating = lifted.length ? slabAt(project, unionParts(lifted.map(({ ring }) => ring)), lifted, front + FLOAT.gap) : { walls: [], tops: [] };
  const sockets = pending.map(({ index, ring }) => ({ index, points: ring.map(([u, v]) => project([u, v, front])) }));
  const shadows = pending.flatMap(({ ring }) => intersectParts(translate(ring, [0, FLOAT.lift - FLOAT.drop]), triangle)
    .flatMap((part) => visibleParts(part[0], pending.map((one) => one.ring)))
    .map((part) => part[0].map(([u, v]) => project([u, v, front]))));
  const covers = [...floating.walls.map((wall) => wall.points), ...floating.tops.map((top) => top.points)];
  const visible = pieces.map((piece, index) => {
    const own = floating.tops.find((top) => top.index === index);
    if (own) return [[own.points]];
    const top = standing.tops.find((entry) => entry.index === index).points;
    return covers.length ? visibleParts(top, covers) : [[top]];
  });
  const painted = [...standing.walls.map((wall) => wall.points), ...standing.tops.map((top) => top.points), ...covers];
  const apex = project([0, counts.length * PYRAMID.rowHeight, front]);
  return { standing, floating, sockets, shadows, visible, painted, extent: extentOf(painted.flat()), centerX: apex[0] };
}

// The leftmost or rightmost painted x across a horizontal band, or null where the band misses the drawing.
function bandReach(painted, top, bottom, sign) {
  const band = [[-PYRAMID.reach, top], [PYRAMID.reach, top], [PYRAMID.reach, bottom], [-PYRAMID.reach, bottom]];
  const xs = painted.flatMap((polygon) => intersectParts(polygon, band).flatMap((part) => part[0].map(([x]) => x)));
  if (!xs.length) return null;
  return sign < 0 ? Math.min(...xs) : Math.max(...xs);
}

export function layoutJigsawPyramid({ components, placedLabel, missingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const scene = sceneOf(components);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const texts = components.map((component, index) => {
    const title = wrapLines(component.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return {
      title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LABEL.titleGap + description.height,
      number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
    };
  });
  const roomiest = scene.visible.map((polygons) => interiorLabelPoint(polygons));
  const sides = roomiest.map((point) => Math.sign(point.x - scene.centerX));
  const centered = sides.flatMap((side, index) => (side === 0 ? [index] : []));
  centered.forEach((index) => { sides[index] = sides.filter((side) => side < 0).length < sides.filter((side) => side > 0).length ? -1 : 1; });
  // Pieces of one tier that label on the same side stack their badges: the one nearest the slope lowest, so the leaders
  // of pieces farther in pass above its badge instead of through it.
  const anchors = roomiest.map((point, index) => {
    const peers = components.flatMap((component, peer) => (component.row === components[index].row && sides[peer] === sides[index] ? [peer] : []))
      .sort((a, b) => Math.abs(roomiest[b].x - scene.centerX) - Math.abs(roomiest[a].x - scene.centerX));
    if (peers.length < 2) return point;
    const polygons = scene.visible[index], ys = polygons.flatMap((polygon) => polygon[0].map(([, y]) => y));
    const top = Math.min(...ys), share = (Math.max(...ys) - top) / peers.length, band = peers.length - 1 - peers.indexOf(index);
    const rows = [[-PYRAMID.reach, top + band * share], [PYRAMID.reach, top + band * share], [PYRAMID.reach, top + (band + 1) * share], [-PYRAMID.reach, top + (band + 1) * share]];
    return interiorLabelPoint(polygons.flatMap((polygon) => intersectParts(polygon[0], rows)));
  });

  const labels = [-1, 1].flatMap((sign) => {
    const members = sides.flatMap((side, index) => (side === sign ? [index] : []));
    const tops = spreadLabels(members.map((index) => ({ center: anchors[index].y, height: texts[index].height })), { top: scene.extent.minY, gap: LABEL.spread });
    return members.map((index, order) => {
      const text = texts[index], top = tops[order], bottom = top + text.height;
      const reach = bandReach(scene.painted, top - LABEL.spread / 2, bottom + LABEL.spread / 2, sign) ?? scene.centerX;
      const textX = roundCoordinate(reach + sign * LABEL.gap), leadY = roundCoordinate(top + text.title.height / 2);
      return {
        index, text, anchor: sign < 0 ? "end" : "start", textX, titleY: roundCoordinate(top),
        left: sign < 0 ? textX - text.width : textX, right: sign < 0 ? textX : textX + text.width, bottom,
        leader: [[anchors[index].x, anchors[index].y], [roundCoordinate(textX - sign * LABEL.lead), leadY]],
      };
    });
  });
  const badges = anchors.map((anchor, index) => ({ index, number: texts[index].number, x: roundCoordinate(anchor.x - badgeSize / 2), y: roundCoordinate(anchor.y - badgeSize / 2) }));

  const placedCount = components.filter((component) => component.placed).length;
  const note = wrapLines(localize("Schematic shape"), { style: TYPE_SCALE.small, maxWidth: LABEL.keyText, measureText });
  const keyItems = [
    measureLegendItem({ label: localize("{0} · {1} of {2}", [placedLabel, placedCount, components.length]) }, { size: "sm", shape: "square", maxWidth: LABEL.keyText, measureText }),
    measureLegendItem({ label: `${missingLabel} · ${components.length - placedCount}` }, { size: "sm", shape: "line", maxWidth: LABEL.keyText, measureText }),
  ];
  const keyWidth = keyItems[0].width + LABEL.keyItemGap + keyItems[1].width + LABEL.keyItemGap + note.width;
  const keyY = roundCoordinate(Math.max(scene.extent.maxY, ...labels.map((label) => label.bottom)) + LABEL.keyGap);
  const keyX = roundCoordinate(scene.centerX - keyWidth / 2);
  const keyHeight = Math.max(note.height, ...keyItems.map((item) => item.height));
  const key = {
    items: keyItems, y: keyY, x: [keyX, roundCoordinate(keyX + keyItems[0].width + LABEL.keyItemGap)],
    note, noteX: roundCoordinate(keyX + keyWidth - note.width), noteY: roundCoordinate(keyY + (keyHeight - note.height) / 2),
  };

  const minX = Math.min(scene.extent.minX, keyX, ...labels.map((label) => label.left));
  const maxX = Math.max(scene.extent.maxX, keyX + keyWidth, ...labels.map((label) => label.right));
  const minY = Math.min(scene.extent.minY, ...labels.map((label) => label.titleY));
  return {
    scene, labels, badges, key, placed: components.map((component) => component.placed),
    offset: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    width: evenCeil(maxX - minX + 2 * padding), height: evenCeil(keyY + keyHeight - minY + 2 * padding),
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

function Slab({ slab, colors, treatment }) {
  const theme = useTheme();
  return <g>
    {slab.walls.map((wall, index) => {
      const fills = prismFaceFills(colors[wall.owner], theme);
      return <StyleShape key={index} points={wall.points} color={wall.facing === "right" ? fills.right : fills.left} treatment={treatment} radius={0} light="upright" />;
    })}
    {slab.tops.map((top) => <StyleSolid key={top.index} faces={{ top: top.points, sides: [] }} color={colors[top.index]} treatment={treatment} />)}
    {slab.tops.map((top) => <polygon key={top.index} points={pointsText(top.points)} fill="none" stroke={theme.colors.surface} strokeWidth={PIECE.seam} strokeLinejoin="round" />)}
  </g>;
}

export function JigsawPyramidBody({ layout, options }) {
  const theme = useTheme();
  const { scene } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const colors = layout.placed.map((placed) => mixHex(accent, theme.colors.surface, placed ? PIECE.pastel : PIECE.pendingPastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
    {scene.sockets.map((socket) => <polygon key={socket.index} points={pointsText(socket.points)} fill={theme.colors.soft} />)}
    <Slab slab={scene.standing} colors={colors} treatment={paint} />
    {scene.sockets.map((socket) => <polygon key={socket.index} points={pointsText(socket.points)} fill="none" stroke={theme.colors.muted} strokeWidth={1.5} strokeDasharray={DASHES.dashed} strokeLinejoin="round" />)}
    {scene.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="cast" />)}
    <Slab slab={scene.floating} colors={colors} treatment={paint} />
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader[0][0]} y1={label.leader[0][1]} x2={label.leader[1][0]} y2={label.leader[1][1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.badges.map((badge) => <Badge key={badge.index} label={badge.number} size={LABEL.badge} x={badge.x} y={badge.y} color={accent} />)}
    {layout.labels.map((label) => <g key={label.index}>
      <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={theme.colors.strong} />
      <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={theme.colors.muted} />
    </g>)}
    <LegendItem legendItem={layout.key.items[0]} x={layout.key.x[0]} y={layout.key.y} color={accent} />
    <LegendItem legendItem={layout.key.items[1]} x={layout.key.x[1]} y={layout.key.y} color={theme.colors.muted} swatchBorder={false} dash={DASHES.dashed} />
    <TextLines textLines={layout.key.note} x={layout.key.noteX} y={layout.key.noteY} textColor={theme.colors.muted} />
  </g>;
}
