import React from "react";
import {
  Callout, TYPE_SCALE, TextLines, interiorLabelPoint, markerExtent, measureCallout, mixHex, roundCoordinate, roundedPolygonPath, seriesColors,
  styleGeometry, styleText, useTheme, visibleParts, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The star is the regular polygon of the pillar count with every side extended to a point. Each ribbon hugs one extended
// side: minBand is its least width as a share of the polygon's apothem (the rest is the open center; wider when the two
// ribbons meeting at a point need it to fill that point), depth its downward thickness, gap the clear space around a
// ribbon where it passes over another, radius its corner rounding.
const STAR = Object.freeze({ minBand: 0.4, depth: 6, gap: 3, radius: 3 });
// Note columns: leader is the shortest run from the star's widest point to a column, rowGap the space between stacked
// notes on one side, and maxWidth is the preferred note wrap width.
const NOTE = Object.freeze({ leader: 30, rowGap: 14, maxWidth: 176 });
// The center label wraps to maxWidth and keeps pad clear of the ribbons around it.
const CENTER = Object.freeze({ maxWidth: 108, pad: 10 });
// Each ribbon's marker sits at the roomiest point of its point piece.
const MARKER = Object.freeze({ size: "md" });

const normal = (index, count) => {
  const angle = ((-90 + (index * 360) / count) * Math.PI) / 180;
  return [Math.cos(angle), Math.sin(angle)];
};

function clipHalfPlane(points, [nx, ny, limit]) {
  const clipped = [];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    const here = nx * point[0] + ny * point[1] - limit, there = nx * next[0] + ny * next[1] - limit;
    if (here <= 0) clipped.push(point);
    if ((here < 0 && there > 0) || (here > 0 && there < 0)) {
      const t = here / (here - there);
      clipped.push([point[0] + (next[0] - point[0]) * t, point[1] + (next[1] - point[1]) * t]);
    }
  });
  return clipped;
}

function convexHull(points) {
  const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const half = (list) => list.reduce((chain, point) => {
    while (chain.length >= 2 && cross(chain[chain.length - 2], chain[chain.length - 1], point) <= 0) chain.pop();
    chain.push(point);
    return chain;
  }, []);
  const lower = half(sorted), upper = half([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

// The two ribbons meeting at a point fill it when each is at least as wide as the point's base midpoint is far from its
// sides.
const bandShare = (count) => Math.max(STAR.minBand, Math.tan(Math.PI / count) * Math.sin((2 * Math.PI) / count));

// Ribbon k runs the whole extended side k + 1 from point k to point k + 2. It owns point k (cut by side k - 1), passes
// under ribbon k - 1 where it crosses side k, over ribbon k + 1 where it crosses side k + 2, and tucks under ribbon
// k + 2, which owns the far point (cut at that ribbon's inner edge). Every ribbon is over one neighbour and under the
// other, so the arms interlock with no ribbon on top of all.
const COVERED_BY = Object.freeze([-1, 2]);
function ribbonPlanes(index, count, apothem, width, grow) {
  const side = (offset) => normal((index + offset + count) % count, count);
  const [ox, oy] = side(1);
  return [[ox, oy, apothem + grow], [-ox, -oy, -(apothem - width) + grow], [...side(-1), apothem + grow], [...side(3), apothem - width + grow]];
}

function ribbonPolygon(planes, apothem) {
  const reach = apothem * 10;
  return planes.reduce(clipHalfPlane, [[-reach, -reach], [reach, -reach], [reach, reach], [-reach, reach]]).map((point) => point.map(roundCoordinate));
}

const extruded = (polygon) => convexHull([...polygon, ...polygon.map(([x, y]) => [x, y + STAR.depth])]);
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nx, ny] = ring[(index + 1) % ring.length];
  return sum + x * ny - nx * y;
}, 0)) / 2;

function starGeometry(count, apothem) {
  const width = apothem * bandShare(count);
  const ribbons = Array.from({ length: count }, (_, index) => {
    const top = ribbonPolygon(ribbonPlanes(index, count, apothem, width, 0), apothem);
    return { top, solid: extruded(top), cover: extruded(ribbonPolygon(ribbonPlanes(index, count, apothem, width, STAR.gap), apothem)) };
  });
  ribbons.forEach((ribbon, index) => {
    ribbons.forEach((other, otherIndex) => {
      const apart = Math.min(Math.abs(index - otherIndex), count - Math.abs(index - otherIndex));
      if (apart > 2 && visibleParts(ribbon.solid, [other.solid]).reduce((sum, polygon) => sum + area(polygon[0]), 0) < area(ribbon.solid) - 0.5) {
        throw new Error(`Star ribbons ${index} and ${otherIndex} overlap without an interlock`);
      }
    });
  });
  return ribbons.map((ribbon, index) => {
    const over = COVERED_BY.map((offset) => ribbons[(index + offset + count) % count].cover);
    const pieces = visibleParts(ribbon.top, over);
    const [nx, ny] = normal(index, count);
    const outward = (polygon) => Math.max(...polygon[0].map(([x, y]) => x * nx + y * ny));
    const point = pieces.reduce((best, piece) => (outward(piece) > outward(best) ? piece : best));
    return { top: pieces, side: visibleParts(ribbon.solid, [ribbon.top, ...over]), marker: interiorLabelPoint([point]), solid: ribbon.solid };
  });
}

function sideNotes(ribbons, callouts) {
  const notes = ribbons.map((ribbon, index) => ({ index, x: ribbon.marker.x, y: ribbon.marker.y, callout: callouts[index], side: ribbon.marker.x > 0 ? "right" : "left" }));
  return ["left", "right"].map((side) => notes.filter((note) => note.side === side).sort((p, q) => p.y - q.y));
}

// The smallest apothem at which stacked notes on each side clear one another, from their markers' spacing at this one.
function crowdedScale(columns) {
  return Math.max(1, ...columns.flatMap((column) => column.slice(1).map((note, index) => (column[index].callout.height + NOTE.rowGap) / (note.y - column[index].y))));
}

export function layoutInterlockingStar(parameters, measureText, options = {}) {
  const style = styleText(options), count = parameters.pillars.length;
  const { padding } = styleGeometry({ spacing: "compact" });
  const callouts = parameters.pillars.map((pillar) => {
    const fit = { maxWidth: NOTE.maxWidth, wordCap: Infinity, measureText };
    const wordCap = Math.max(wordFitWidth(pillar.title, style.title, fit), wordFitWidth(pillar.description, TYPE_SCALE.small, fit));
    return measureCallout(pillar, { ...fit, wordCap, measureText, style });
  });
  const center = wrapLines(parameters.center, { maxWidth: CENTER.maxWidth, wordCap: Infinity, style: style.title, measureText });
  let apothem = Math.ceil((Math.hypot(center.width / 2, center.height / 2) + CENTER.pad + STAR.depth) / (1 - bandShare(count)));
  let ribbons = starGeometry(count, apothem), columns = sideNotes(ribbons, callouts);
  for (let scale = crowdedScale(columns); scale > 1; scale = crowdedScale(columns)) {
    apothem = Math.ceil(apothem * scale) + 1;
    ribbons = starGeometry(count, apothem);
    columns = sideNotes(ribbons, callouts);
  }
  const reach = markerExtent(MARKER.size);
  ribbons.forEach((ribbon, index) => {
    if (ribbon.marker.clearance < reach + STAR.gap) throw new Error(`Star ribbon ${index} has no room for its marker`);
  });
  const solidPoints = ribbons.flatMap((ribbon) => ribbon.solid);
  const starLeft = Math.min(...solidPoints.map(([x]) => x)), starRight = Math.max(...solidPoints.map(([x]) => x));
  const leftX = starLeft - NOTE.leader, rightX = starRight + NOTE.leader;
  const notes = columns.flat().map((note) => ({ ...note, x: note.side === "left" ? leftX : rightX, top: note.y - note.callout.lineY }));
  const boxes = [
    ...solidPoints.map(([x, y]) => [x, y, x, y]),
    ...notes.map((note) => [note.side === "left" ? note.x - note.callout.width : note.x, note.top, note.side === "left" ? note.x : note.x + note.callout.width, note.top + note.callout.height]),
  ];
  const minX = Math.min(...boxes.map((box) => box[0])), minY = Math.min(...boxes.map((box) => box[1]));
  const maxX = Math.max(...boxes.map((box) => box[2])), maxY = Math.max(...boxes.map((box) => box[3]));
  const shift = ([x, y]) => [roundCoordinate(padding + x - minX), roundCoordinate(padding + y - minY)];
  const shiftPieces = (pieces) => pieces.map((polygon) => polygon.map((ring) => ring.map(shift)));
  return {
    ribbons: ribbons.map((ribbon) => ({ top: shiftPieces(ribbon.top), side: shiftPieces(ribbon.side) })),
    notes: notes.map((note) => {
      const [x, top] = shift([note.x, note.top]), [anchorX, anchorY] = shift([ribbons[note.index].marker.x, ribbons[note.index].marker.y]);
      return { index: note.index, callout: note.callout, side: note.side, x, top, anchorX, anchorY };
    }),
    center: { lines: center, origin: shift([0, -center.height / 2]) },
    width: Math.ceil(maxX - minX + 2 * padding),
    height: Math.ceil(maxY - minY + 2 * padding),
  };
}

const piecePath = (pieces) => pieces.map((polygon) => polygon.map((ring) => roundedPolygonPath(ring, STAR.radius)).join("")).join("");

export function InterlockingStarBody({ layout }) {
  const theme = useTheme();
  const colors = seriesColors(layout.ribbons.length, { palette: theme.colors.palette, theme });
  const fills = colors.map((color) => mixHex(color, theme.colors.surface, 0.24));
  return (
    <g>
      {layout.ribbons.map((ribbon, index) => <path key={`side-${index}`} d={piecePath(ribbon.side)} fill={mixHex(fills[index], theme.colors.strong, 0.26)} fillRule="evenodd" />)}
      {layout.ribbons.map((ribbon, index) => <path key={`top-${index}`} d={piecePath(ribbon.top)} fill={fills[index]} fillRule="evenodd" />)}
      <TextLines textLines={layout.center.lines} x={layout.center.origin[0]} y={layout.center.origin[1]} anchor="middle" />
      {layout.notes.map((note) => (
        <Callout
          key={note.index}
          callout={note.callout}
          x={note.x}
          y={note.top}
          side={note.side}
          anchorX={note.anchorX}
          anchorY={note.anchorY}
          marker={{ size: MARKER.size, backdrop: fills[note.index] }}
          color={colors[note.index]}
        />
      ))}
    </g>
  );
}
