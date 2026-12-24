import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Pill, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, calendarDay, contactShadow, evenCeil, extrusionFaces, isometricProjection,
  measureBadgeLabel, measurePill, mixHex, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen from above at unitY / unitX; the lane runs turn degrees from the floor's u axis, so it recedes
// gently from back left to front right.
const VIEW = Object.freeze({ unitX: 1, unitY: 0.5, unitZ: 1, turn: -30 });
// The lane is length floor units from the first start to the last end, width across and thickness tall; lane lines sit
// inset from its long edges; leg colors are mixed pastel toward the surface.
const TRACK = Object.freeze({ length: 620, width: 64, thickness: 12, inset: 4, line: 1.5, zoneLine: 2, contact: 3, pastel: 0.06 });
// A baton is a round solid length long and radius thick, sampled at sides points; a dropped one lies drop units in front
// of the lane, turned tilt degrees off it.
const BATON = Object.freeze({ length: 26, radius: 4, sides: 20, drop: 22, tilt: 28, contact: 2 });
// Leg labels stand rise px above the lane's back edge: a numbered badge, then text textGap past it, wrapped at text px,
// spread at least spread apart; leaders end in a dot of radius dot.
const LABEL = Object.freeze({ badge: "sm", textGap: 8, text: 170, lineGap: 2, rise: 28, spread: 16, dot: 3 });
// Handoff pills hang drop px below whatever is lowest at their handoff, spread at least spread apart.
const HANDOFF = Object.freeze({ drop: 18, spread: 10 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const ALONG = [Math.cos(radians(VIEW.turn)), Math.sin(radians(VIEW.turn))];
const ACROSS = [Math.cos(radians(VIEW.turn + 90)), Math.sin(radians(VIEW.turn + 90))];

// Lane coordinates [s, w]: s runs along the lane, w across it from its back edge, as floor [u, v] points.
const floorPoint = ([s, w]) => [s * ALONG[0] + w * ACROSS[0], s * ALONG[1] + w * ACROSS[1]];
const laneView = (iso) => ([s, w, z]) => iso([...floorPoint([s, w]), z]);

const rectangle = (s0, s1, w0, w1) => [[s0, w0], [s1, w0], [s1, w1], [s0, w1]];

// A baton lying on the floor at height z, centered on [s, w] and turned angle degrees from the lane: a round profile
// across its axis extruded along it, so its far end shows as a lit cap.
function batonFaces(lane, [s, w], z, angle) {
  const axis = [Math.cos(radians(angle)), Math.sin(radians(angle))], side = [-axis[1], axis[0]];
  const ring = Array.from({ length: BATON.sides }, (_, index) => {
    const turn = (index * 2 * Math.PI) / BATON.sides;
    return [BATON.radius * Math.cos(turn), BATON.radius * (1 + Math.sin(turn))];
  });
  const view = ([across, height, along]) => lane([s + axis[0] * along + side[0] * across, w + axis[1] * along + side[1] * across, z + height]);
  const footprint = rectangle(-BATON.length / 2, BATON.length / 2, -BATON.radius, BATON.radius)
    .map(([along, across]) => floorPoint([s + axis[0] * along + side[0] * across, w + axis[1] * along + side[1] * across]));
  return { faces: extrusionFaces(view, [ring], -BATON.length / 2, BATON.length), footprint };
}

// The handoff between consecutive phases: days of overlap (positive), a same-day handoff (zero) or a gap (negative).
function handoffText(days, localize) {
  if (days > 0) return localize("{0}-day overlap", [days]);
  if (days < 0) return localize("{0}-day gap", [-days]);
  return localize("Same-day handoff");
}

const extent = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

export function layoutRelayTrack({ phases }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const days = phases.map((phase) => [calendarDay(phase.start, "start"), calendarDay(phase.end, "end")]);
  const first = days[0][0], last = days.at(-1)[1];
  const along = (day) => valuePosition(day, first, last) * TRACK.length;

  const handoffs = phases.slice(1).map((_, offset) => {
    const index = offset + 1, previousEnd = days[index - 1][1], start = days[index][0];
    const overlap = previousEnd - start;
    const from = along(Math.min(previousEnd, start)), to = along(Math.max(previousEnd, start));
    return { index, overlap, from, to, middle: (from + to) / 2, pill: measurePill(handoffText(overlap, localize), { measureText }) };
  });

  // Each phase's own stretch, full width, and each overlap split into the outgoing leg's back half and the incoming
  // leg's front half, ordered back to front.
  const pieces = phases.flatMap((_, index) => {
    const before = handoffs[index - 1], after = handoffs[index];
    const from = before && before.overlap > 0 ? before.to : along(days[index][0]);
    const to = after && after.overlap > 0 ? after.from : along(days[index][1]);
    const own = to > from ? [{ phase: index, s0: from, s1: to, w0: 0, w1: TRACK.width }] : [];
    const shared = after && after.overlap > 0
      ? [{ phase: index, s0: after.from, s1: after.to, w0: 0, w1: TRACK.width / 2 }, { phase: index + 1, s0: after.from, s1: after.to, w0: TRACK.width / 2, w1: TRACK.width }]
      : [];
    return [...own, ...shared];
  });
  const runs = handoffs.filter((handoff) => handoff.overlap < 0)
    .reduce((list, gap) => [...list.slice(0, -1), [list.at(-1)[0], gap.from], [gap.to, TRACK.length]], [[0, TRACK.length]]);

  const texts = phases.map((phase, index) => {
    const owner = wrapLines(phase.owner, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const label = wrapLines(phase.label, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const dates = wrapLines(`${phase.start} – ${phase.end}`, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const textHeight = owner.height + LABEL.lineGap + label.height + dates.height;
    const width = badgeSize + LABEL.textGap + Math.ceil(Math.max(owner.width, label.width, dates.width));
    return { owner, label, dates, textHeight, width, height: Math.max(badgeSize, textHeight), number: measureBadgeLabel(String(index + 1), { size: LABEL.badge, measureText }) };
  });

  const build = (iso) => {
    const lane = laneView(iso);
    const solids = pieces.map((piece) => ({ ...piece, faces: extrusionFaces(lane, [rectangle(piece.s0, piece.s1, piece.w0, piece.w1)], 0, TRACK.thickness) }));
    const shadows = runs.map(([s0, s1]) => contactShadow(iso, rectangle(s0, s1, 0, TRACK.width).map(floorPoint), 0, TRACK.contact));
    const laneLines = runs.flatMap(([s0, s1]) => [TRACK.inset, TRACK.width - TRACK.inset].map((w) => [lane([s0, w, TRACK.thickness]), lane([s1, w, TRACK.thickness])]));
    const zoneLines = handoffs.filter((handoff) => handoff.overlap >= 0)
      .flatMap((handoff) => [...new Set([handoff.from, handoff.to])].map((s) => [lane([s, 0, TRACK.thickness]), lane([s, TRACK.width, TRACK.thickness])]));
    const batons = handoffs.map((handoff) => {
      const dropped = handoff.overlap < 0;
      const baton = dropped
        ? batonFaces(lane, [handoff.middle, TRACK.width + BATON.drop], 0, BATON.tilt)
        : batonFaces(lane, [handoff.middle, TRACK.width / 2], TRACK.thickness, 0);
      return { index: handoff.index, dropped, ...baton, shadow: dropped ? contactShadow(iso, baton.footprint, 0, BATON.contact) : null };
    });

    const backEdge = [lane([0, 0, TRACK.thickness]), lane([TRACK.length, 0, TRACK.thickness])];
    const backEdgeY = (x) => backEdge[0][1] + ((Math.min(Math.max(x, backEdge[0][0]), backEdge[1][0]) - backEdge[0][0]) / (backEdge[1][0] - backEdge[0][0])) * (backEdge[1][1] - backEdge[0][1]);
    const anchors = phases.map((_, index) => {
      const own = pieces.find((piece) => piece.phase === index && piece.w0 === 0 && piece.w1 === TRACK.width)
        ?? pieces.find((piece) => piece.phase === index);
      return lane([(own.s0 + own.s1) / 2, 0, TRACK.thickness]);
    });
    const lefts = spreadLabels(texts.map((text, index) => ({ center: anchors[index][0], height: text.width })), { top: -Infinity, gap: LABEL.spread });
    const labels = texts.map((text, index) => {
      const left = lefts[index], right = left + text.width;
      const bottom = Math.min(anchors[index][1], backEdgeY(left), backEdgeY(right)) - LABEL.rise;
      const top = roundCoordinate(bottom - text.height);
      const leaderX = roundCoordinate(Math.min(Math.max(anchors[index][0], left + badgeSize / 2), right - badgeSize / 2));
      return {
        index, text, left, top, right, bottom: top + text.height,
        badgeX: left, badgeY: top, textX: roundCoordinate(left + badgeSize + LABEL.textGap), textY: roundCoordinate(top + (text.height - text.textHeight) / 2),
        leader: { from: anchors[index], to: [leaderX, roundCoordinate(top + text.height + LABEL.dot)] },
      };
    });

    const frontEdge = (s) => lane([s, TRACK.width, 0]);
    const [frontStart, frontEnd] = [frontEdge(0), frontEdge(TRACK.length)];
    const frontEdgeY = (x) => frontStart[1] + ((Math.min(Math.max(x, frontStart[0]), frontEnd[0]) - frontStart[0]) / (frontEnd[0] - frontStart[0])) * (frontEnd[1] - frontStart[1]);
    const pillLefts = spreadLabels(handoffs.map((handoff) => ({ center: frontEdge(handoff.middle)[0], height: handoff.pill.width })), { top: -Infinity, gap: HANDOFF.spread });
    const pills = handoffs.map((handoff, order) => {
      const baton = batons[order], left = pillLefts[order], right = left + handoff.pill.width;
      const box = extent(facePoints(baton.faces));
      const from = baton.dropped ? [roundCoordinate((box.minX + box.maxX) / 2), box.maxY] : frontEdge(handoff.middle);
      const top = roundCoordinate(Math.max(from[1], frontEdgeY(left), frontEdgeY(right)) + HANDOFF.drop);
      const toX = roundCoordinate(Math.min(Math.max(from[0], left + handoff.pill.height / 2), right - handoff.pill.height / 2));
      return { index: handoff.index, pill: handoff.pill, x: left, y: top, leader: { from, to: [toX, top] } };
    });

    const points = [
      ...solids.flatMap((solid) => facePoints(solid.faces)), ...shadows.flat(),
      ...batons.flatMap((baton) => [...facePoints(baton.faces), ...(baton.shadow ?? [])]),
      ...labels.flatMap((label) => [[label.left, label.top], [label.right, label.bottom]]),
      ...pills.flatMap((pill) => [[pill.x, pill.y], [pill.x + pill.pill.width, pill.y + pill.pill.height]]),
    ];
    return { solids, shadows, laneLines, zoneLines, batons, labels, pills, bounds: extent(points) };
  };

  const draft = build(isometricProjection({ x: 0, y: 0, ...VIEW })).bounds;
  const placed = build(isometricProjection({ x: roundCoordinate(padding - draft.minX), y: roundCoordinate(padding - draft.minY), ...VIEW }));
  return { ...placed, width: evenCeil(placed.bounds.maxX + padding), height: evenCeil(placed.bounds.maxY + padding) };
}

const linePoints = (points) => points.map((point) => point.join(",")).join(" ");

export function RelayTrackBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.labels.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {layout.batons.filter((baton) => baton.shadow).map((baton) => <SolidShadow key={baton.index} points={baton.shadow} kind="contact" />)}
    {layout.solids.map((solid, index) => <StyleSolid key={index} faces={solid.faces} color={mixHex(tones[solid.phase], theme.colors.surface, TRACK.pastel)} treatment={paint} />)}
    {layout.laneLines.map((line, index) => <polyline key={index} points={linePoints(line)} fill="none" stroke={theme.colors.surface} strokeWidth={TRACK.line} strokeLinecap="round" />)}
    {layout.zoneLines.map((line, index) => <polyline key={index} points={linePoints(line)} fill="none" stroke={theme.colors.surface} strokeWidth={TRACK.zoneLine} strokeLinecap="round" />)}
    {layout.batons.map((baton) => <StyleSolid key={baton.index} faces={baton.faces} color={theme.colors.strong} treatment={paint} />)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.muted} />)}
    {layout.pills.map((pill) => <Connector key={pill.index} x1={pill.leader.from[0]} y1={pill.leader.from[1]} x2={pill.leader.to[0]} y2={pill.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.pills.map((pill) => <Pill key={pill.index} pill={pill.pill} x={pill.x} y={pill.y} color={theme.colors.muted} />)}
    {layout.labels.map((label) => {
      const tone = tones[label.index], { text } = label;
      return <g key={label.index}>
        <Badge label={text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={tone} variant="solid" />
        <TextLines textLines={text.owner} x={label.textX} y={label.textY} textColor={theme.colors.strong} />
        <TextLines textLines={text.label} x={label.textX} y={label.textY + text.owner.height + LABEL.lineGap} textColor={theme.colors.body} />
        <TextLines textLines={text.dates} x={label.textX} y={label.textY + text.owner.height + LABEL.lineGap + text.label.height} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
