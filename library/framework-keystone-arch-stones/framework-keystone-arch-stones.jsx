import React from "react";
import {
  Connector, MARKER_SIZES, Marker, TextFitError, TextLines, TYPE_SCALE, evenCeil, mixHex, prismFaceFills, roundCoordinate, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The ring of stones: a semicircle of this inner radius and thickness, its curves sampled every few degrees.
const ARCH = Object.freeze({ innerRadius: 172, thickness: 104, sampleDegrees: 3 });
// How far the keystone stands proud of the ring above and below it.
const KEYSTONE = Object.freeze({ rise: 14, drop: 8 });
// A pier reaches past the ring on both sides and is at least this tall; its text keeps this padding.
const PIER = Object.freeze({ outer: 26, inner: 12, minHeight: 84, padding: 12, textGap: 4 });
const DECK = Object.freeze({ minHeight: 44, padding: 12 });
// Every part is extruded back by this offset, up and to the right, so tops and right-facing sides show.
const DEPTH = Object.freeze({ x: 26, y: 18 });
// A stone's name sits on its face when the whole text box, with its inset, lies inside the wedge; otherwise it moves
// outside the ring on a leader.
const LABEL = Object.freeze({ stoneWidth: 86, stoneWordCap: 150, inset: 5, seatStep: 2, leaderWidth: 124, leaderWordCap: 150, reach: 22, gap: 6, anchorInset: 18 });
// How far each part's color moves from the accent toward the surface, and how much an underside darkens.
const TINT = Object.freeze({ stone: 0.7, pier: 0.56, deck: 0.56, underside: 0.14 });
const JOINT_WIDTH = 1.5;
const PADDING = 4;

const radians = (degrees) => (degrees * Math.PI) / 180;
const polar = (radius, degrees) => [radius * Math.cos(radians(degrees)), radius * Math.sin(radians(degrees))];
const shifted = ([x, y]) => [x + DEPTH.x, y + DEPTH.y];
const VIEW_DEGREES = (Math.atan2(DEPTH.y, DEPTH.x) * 180) / Math.PI;

function arcPoints(radius, from, to) {
  const steps = Math.max(1, Math.ceil((to - from) / ARCH.sampleDegrees));
  return Array.from({ length: steps + 1 }, (_, index) => polar(radius, from + ((to - from) * index) / steps));
}

// The wall an outline run sweeps as it is extruded back; `light` is how far its outward normal points up (1 a top, 0 a
// right-facing side, below 0 an underside).
const wall = (role, run, light) => ({ role, light, points: [...run, ...run.toReversed().map(shifted)] });

function boxSolid(role, { left, right, bottom, top }) {
  return {
    walls: [wall(role, [[left, top], [right, top]], 1), wall(role, [[right, top], [right, bottom]], 0)],
    front: { role, points: [[left, bottom], [right, bottom], [right, top], [left, top]] },
  };
}

function stoneSolid({ start, end }, inner, outer) {
  const middle = (from, to) => Math.sin(radians((from + to) / 2));
  const extradosEnd = Math.min(end, VIEW_DEGREES + 90), intradosStart = Math.max(start, VIEW_DEGREES + 90);
  return {
    walls: [
      ...(extradosEnd > start ? [wall("stone", arcPoints(outer, start, extradosEnd), middle(start, extradosEnd))] : []),
      ...(intradosStart < end ? [wall("stone", arcPoints(inner, intradosStart, end), -middle(intradosStart, end))] : []),
    ],
    front: { role: "stone", points: [...arcPoints(outer, start, end), ...arcPoints(inner, start, end).toReversed()] },
  };
}

function keystoneSolid({ start, end }, inner, outer) {
  const low = inner - KEYSTONE.drop, high = outer + KEYSTONE.rise;
  return {
    walls: [wall("keystone", [polar(low, start), polar(high, start)], -Math.cos(radians(start)))],
    front: { role: "keystone", points: [polar(low, start), polar(high, start), polar(high, end), polar(low, end)] },
  };
}

// The center of the text box on the stone's center line, as near mid-thickness as it fits, or nothing when it fits nowhere.
function seatInStone(block, { start, end }, inner, outer) {
  const halfWidth = block.width / 2 + LABEL.inset, halfHeight = block.height / 2 + LABEL.inset;
  const inside = ([x, y]) => {
    const radius = Math.hypot(x, y), degrees = (Math.atan2(y, x) * 180) / Math.PI;
    return radius >= inner && radius <= outer && degrees >= start && degrees <= end;
  };
  const middle = (inner + outer) / 2, offsets = [-1, 0, 1];
  const candidates = Array.from({ length: Math.floor((outer - inner) / LABEL.seatStep) + 1 }, (_, index) => inner + index * LABEL.seatStep)
    .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  for (const radius of candidates) {
    const [x, y] = polar(radius, (start + end) / 2);
    if (offsets.every((across) => offsets.every((up) => inside([x + across * halfWidth, y + up * halfHeight])))) return [x, y];
  }
  return null;
}

export function layoutKeystoneArch({ roof, hub, left, right }, measureText) {
  const count = left.components.length, span = 180 / (count * 2 + 1);
  const wrap = (text, style, maxWidth, wordCap) => wrapLines(text, { style, maxWidth, wordCap, measureText });

  const keystone = { start: count * span, end: (count + 1) * span };
  const hubTitle = wrap(hub.title, TYPE_SCALE.bodyStrong, LABEL.stoneWidth, LABEL.stoneWordCap);
  // A wider central word needs a larger radius at the same wedge angle. Keep the stone thickness.
  let inner = ARCH.innerRadius;
  let hubSeat = seatInStone(hubTitle, keystone, inner, inner + ARCH.thickness);
  if (!hubSeat) {
    const halfWidth = hubTitle.width / 2 + LABEL.inset;
    inner = evenCeil(halfWidth / Math.tan(radians(span / 2)) + hubTitle.height / 2 + LABEL.inset);
    hubSeat = seatInStone(hubTitle, keystone, inner, inner + ARCH.thickness);
    if (!hubSeat) throw new TextFitError(`"${hub.title}" does not fit on the keystone; shorten it to one or two short words`);
  }
  const outer = inner + ARCH.thickness;

  const pierWidth = ARCH.thickness + PIER.outer + PIER.inner, pierTextWidth = pierWidth - PIER.padding * 2;
  const pierTexts = [left, right].map(({ foundation }) => ({
    title: wrap(foundation.title, TYPE_SCALE.title, pierTextWidth),
    description: wrap(foundation.description, TYPE_SCALE.small, pierTextWidth),
  }));
  const pierTextHeight = ({ title, description }) => title.height + PIER.textGap + description.height;
  const pierHeight = evenCeil(Math.max(PIER.minHeight, ...pierTexts.map((text) => pierTextHeight(text) + PIER.padding * 2)));
  const reach = outer + PIER.outer;
  const piers = [{ left: -reach, right: -(inner - PIER.inner) }, { left: inner - PIER.inner, right: reach }].map((pier) => ({ ...pier, bottom: -pierHeight, top: 0 }));

  const deckBottom = (outer + KEYSTONE.rise) * Math.cos(radians(span / 2));
  const deckTitle = wrap(roof.title, TYPE_SCALE.title, reach * 2 - DECK.padding * 2);
  const deckHeight = evenCeil(Math.max(DECK.minHeight, deckTitle.height + DECK.padding * 2));
  const deck = { left: -reach, right: reach, bottom: deckBottom, top: deckBottom + deckHeight };

  const sideStones = [
    ...right.components.map(({ title }, index) => ({ title, side: 1, start: index * span, end: (index + 1) * span })),
    ...left.components.map(({ title }, index) => ({ title, side: -1, start: 180 - (index + 1) * span, end: 180 - index * span })),
  ];


  const texts = [], leaders = [];
  const centered = (block, x, middleY, tone) => texts.push({ block, x, top: middleY + block.height / 2, anchor: "middle", tone });
  for (const stone of sideStones) {
    const block = wrap(stone.title, TYPE_SCALE.bodyStrong, LABEL.stoneWidth, LABEL.stoneWordCap);
    const seat = seatInStone(block, stone, inner, outer);
    if (seat) {
      centered(block, seat[0], seat[1], "strong");
      continue;
    }
    const outside = wrap(stone.title, TYPE_SCALE.bodyStrong, LABEL.leaderWidth, LABEL.leaderWordCap);
    const middle = (stone.start + stone.end) / 2, [edgeX, edgeY] = polar(outer, middle);
    const textX = stone.side < 0 ? edgeX - LABEL.reach : edgeX + DEPTH.x + LABEL.reach;
    const top = edgeY + outside.height / 2;
    if (top > deckBottom - LABEL.inset || top - outside.height < DEPTH.y + LABEL.inset) {
      throw new TextFitError(`"${stone.title}" fits neither on its stone nor beside it; shorten it to one or two short words`);
    }
    texts.push({ block: outside, x: textX, top, anchor: stone.side < 0 ? "end" : "start", tone: "strong", extent: textX + stone.side * outside.width });
    const from = [textX - stone.side * LABEL.gap, edgeY], anchor = polar(outer - LABEL.anchorInset, middle);
    const length = Math.hypot(anchor[0] - from[0], anchor[1] - from[1]), stop = MARKER_SIZES.sm.discRadius / length;
    leaders.push({ from, anchor, to: [anchor[0] + (from[0] - anchor[0]) * stop, anchor[1] + (from[1] - anchor[1]) * stop] });
  }
  centered(hubTitle, hubSeat[0], hubSeat[1], "keystone");
  centered(deckTitle, 0, (deck.bottom + deck.top) / 2, "strong");
  piers.forEach((pier, index) => {
    const { title, description } = pierTexts[index], x = (pier.left + pier.right) / 2;
    const top = -(pierHeight - pierTextHeight(pierTexts[index])) / 2;
    texts.push({ block: title, x, top, anchor: "middle", tone: "strong" });
    texts.push({ block: description, x, top: top - title.height - PIER.textGap, anchor: "middle", tone: "body" });
  });

  const solids = [
    ...piers.map((pier) => boxSolid("pier", pier)),
    ...sideStones.map((stone) => stoneSolid(stone, inner, outer)),
    keystoneSolid(keystone, inner, outer),
    boxSolid("deck", deck),
  ];
  const extents = texts.flatMap((text) => (text.extent === undefined ? [] : [text.extent]));
  const minX = Math.min(-reach, ...extents), maxX = Math.max(reach + DEPTH.x, ...extents), maxY = deck.top + DEPTH.y;
  const place = ([x, y]) => [roundCoordinate(x - minX + PADDING), roundCoordinate(maxY - y + PADDING)];
  const placeFace = (face) => ({ ...face, points: face.points.map(place) });

  return {
    width: evenCeil(maxX - minX + PADDING * 2),
    height: evenCeil(maxY + pierHeight + PADDING * 2),
    walls: solids.flatMap((solid) => solid.walls).map(placeFace),
    fronts: solids.map((solid) => placeFace(solid.front)),
    texts: texts.map(({ block, x, top, anchor, tone }) => {
      const [textX, textY] = place([x, top]);
      return { block, x: textX, y: textY, anchor, tone };
    }),
    leaders: leaders.map(({ from, to, anchor }) => ({ from: place(from), to: place(to), anchor: place(anchor) })),
  };
}

const facePath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

export function KeystoneArchBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const shade = theme.mode === "dark" ? colors.surface : colors.strong;
  const fills = {
    stone: prismFaceFills(mixHex(accent, colors.surface, TINT.stone), theme),
    pier: prismFaceFills(mixHex(accent, colors.surface, TINT.pier), theme),
    deck: prismFaceFills(mixHex(accent, colors.surface, TINT.deck), theme),
    keystone: prismFaceFills(accent, theme),
  };
  const wallFill = ({ role, light }) => (light >= 0 ? mixHex(fills[role].right, fills[role].top, light) : mixHex(fills[role].right, shade, -light * TINT.underside));
  const inks = { strong: colors.strong, body: colors.body, keystone: textOn(accent) };
  const joint = { stroke: colors.surface, strokeWidth: JOINT_WIDTH, strokeLinejoin: "round" };

  return <g>
    {layout.walls.map((face, index) => <path key={index} d={facePath(face.points)} fill={wallFill(face)} {...joint} />)}
    {layout.fronts.map((face, index) => <path key={index} d={facePath(face.points)} fill={fills[face.role].left} {...joint} />)}
    {layout.leaders.map(({ from, to, anchor }, index) => <g key={index}>
      <Connector x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={colors.muted} />
      <Marker x={anchor[0]} y={anchor[1]} size="sm" color={accent} />
    </g>)}
    {layout.texts.map(({ block, x, y, anchor, tone }, index) => <TextLines key={index} textLines={block} x={x} y={y} anchor={anchor} textColor={inks[tone]} />)}
  </g>;
}
