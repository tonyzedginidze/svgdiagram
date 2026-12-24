import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Pill, STATUS_TONES, StyleShape, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, measureBadgeLabel, measurePill,
  mixHex, prismFaceFills, rampColors, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The cone lies on its side, its tip at now and its mouth at the horizon length px to the right; the outer mouth is
// radius px high either side of the axis, and a circle at the mouth shows depth of its height across, as an ellipse.
// Curves are sampled segments times a full turn.
const CONE = Object.freeze({ length: 460, radius: 140, depth: 0.32, segments: 96 });
// The preferred scenario's mouth: centred offset of the outer radius above the axis, radius of it across.
const PREFERRED = Object.freeze({ offset: 0.34, radius: 0.34, edge: 1.5, veil: 0.55, wash: 0.3 });
// Leaders leave each ring at angle degrees below its right side, run at least run px past the mouth to the labels, and
// end gap px short of a badge; label blocks stand at least spread apart.
const LEADER = Object.freeze({ angle: 40, preferredAngle: 40, run: 56, gap: 6, dot: 3, spread: 12 });
// A label is a badge, then its text textGap past it, wrapped at text px, the description titleGap below the title.
const LABEL = Object.freeze({ badge: "sm", textGap: 10, text: 220, titleGap: 2 });
// The time axis runs gap px under the cone from the tip to overrun px past the mouth; its date pills hang pillGap below.
const AXIS = Object.freeze({ gap: 30, overrun: 34, pillGap: 10, marker: "sm" });
// Scenario rings deepen from the outer (faintest) to the inner one.
const RAMP = Object.freeze({ faintest: 0.78, deepest: 0.1 });
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
const SCHEMATIC_NOTE = "Schematic widths";

const TURN = 2 * Math.PI;
const wrapAngle = (angle) => ((angle % TURN) + TURN) % TURN;
const pointOf = (point) => point.map(roundCoordinate);

// A circle of radius r at the mouth plane, centred at [x, y], seen as an ellipse: angle 0 points right, PI/2 down.
const ellipsePoint = ([x, y], r, angle) => [x + r * CONE.depth * Math.cos(angle), y + r * Math.sin(angle)];

function distinct(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

function arcPoints(center, r, from, span) {
  const count = Math.max(2, Math.ceil((Math.abs(span) / TURN) * CONE.segments) + 1);
  return Array.from({ length: count }, (_, index) => pointOf(ellipsePoint(center, r, from + (span * index) / (count - 1))));
}

// The visible side of a cone from the apex to a mouth circle: the apex, then the mouth's rim between the two silhouette
// tangents, along the half that faces the apex. A point P(t) on the ellipse is a tangency when apex-to-P is parallel to
// the ellipse's direction there: b dx cos t + a dy sin t + a b = 0.
function coneSide(apex, center, r) {
  const a = r * CONE.depth, b = r, dx = center[0] - apex[0], dy = center[1] - apex[1];
  const p = b * dx, q = a * dy, reach = Math.hypot(p, q);
  const turn = Math.atan2(q, p), spread = Math.acos((-a * b) / reach);
  const first = wrapAngle(turn - spread), second = wrapAngle(turn + spread);
  const toward = wrapAngle(Math.atan2((apex[1] - center[1]) / b, (apex[0] - center[0]) / a));
  const span = wrapAngle(second - first);
  const rim = wrapAngle(toward - first) < span ? arcPoints(center, r, first, span) : arcPoints(center, r, first, span - TURN);
  return { points: distinct([pointOf(apex), ...rim]), rim };
}

const mouth = (center, r) => distinct(arcPoints(center, r, 0, TURN).slice(0, -1));

export function layoutFuturesCone({ scenarios, preferred, start, end }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const labelText = (item) => {
    const title = wrapLines(item.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(item.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { title, description, height: Math.max(badgeSize, title.height + LABEL.titleGap + description.height), width: Math.ceil(Math.max(title.width, description.width)) };
  };
  const pills = { start: measurePill(start, { measureText }), end: measurePill(end, { measureText }), note: measurePill(localize(SCHEMATIC_NOTE), { size: "sm", measureText }) };
  const apexX = padding + Math.max(pills.start.width / 2, markerExtent(AXIS.marker));
  const axisY = padding + CONE.radius;
  const apex = [apexX, axisY], center = [apexX + CONE.length, axisY];
  const radii = scenarios.map((_, index) => (CONE.radius * (index + 1)) / scenarios.length);
  const rings = scenarios.map((scenario, index) => ({
    index, r: radii[index], side: coneSide(apex, center, radii[index]), cap: mouth(center, radii[index]),
    anchorRadius: index ? (radii[index] + radii[index - 1]) / 2 : radii[index] / 2,
  }));
  const preferredCenter = [center[0], axisY - CONE.radius * PREFERRED.offset], preferredRadius = CONE.radius * PREFERRED.radius;
  const preferredShape = preferred && { side: coneSide(apex, preferredCenter, preferredRadius), cap: mouth(preferredCenter, preferredRadius), center: preferredCenter, r: preferredRadius };

  const angle = (LEADER.angle * Math.PI) / 180;
  const anchors = [
    ...(preferred ? [{ key: "preferred", text: labelText(preferred), from: pointOf(ellipsePoint(preferredCenter, preferredRadius, -angle)) }] : []),
    ...rings.map((ring) => ({ key: ring.index, text: labelText(scenarios[ring.index]), from: pointOf(ellipsePoint(center, ring.anchorRadius, angle)) })),
  ];
  const badgeX = center[0] + CONE.radius * CONE.depth + LEADER.run;
  const tops = spreadLabels(anchors.map((anchor) => ({ center: anchor.from[1], height: anchor.text.height })), { top: padding, gap: LEADER.spread });
  const labels = anchors.map((anchor, order) => {
    const y = tops[order] + anchor.text.height / 2;
    return {
      ...anchor, number: typeof anchor.key === "number" ? measureBadgeLabel(String(anchor.key + 1), { size: LABEL.badge, measureText }) : undefined,
      to: pointOf([badgeX - LEADER.gap, y]), badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2),
      textX: roundCoordinate(badgeX + badgeSize + LABEL.textGap), titleY: roundCoordinate(y - (anchor.text.title.height + LABEL.titleGap + anchor.text.description.height) / 2),
      right: badgeX + badgeSize + LABEL.textGap + anchor.text.width, bottom: tops[order] + anchor.text.height,
    };
  });

  const timeY = axisY + CONE.radius + AXIS.gap;
  const pillY = timeY + markerExtent(AXIS.marker) + AXIS.pillGap;
  const axis = {
    y: timeY, from: apexX, to: center[0] + CONE.radius * CONE.depth + AXIS.overrun, now: apexX, horizon: center[0],
    start: { pill: pills.start, x: roundCoordinate(apexX - pills.start.width / 2), y: pillY },
    end: { pill: pills.end, x: roundCoordinate(center[0] - pills.end.width / 2), y: pillY },
    note: { pill: pills.note, x: roundCoordinate((apexX + center[0] - pills.note.width) / 2), y: roundCoordinate(pillY + (pills.start.height - pills.note.height) / 2) },
  };
  const right = Math.max(axis.to, axis.end.x + pills.end.width, ...labels.map((label) => label.right));
  const bottom = Math.max(pillY + pills.start.height, ...labels.map((label) => label.bottom));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    apex: pointOf(apex), center: pointOf(center), rings, preferred: preferredShape, labels, axis,
  };
}

function Rim({ points, color, width = RIM.width, opacity = RIM.opacity, closed = false }) {
  const Shape = closed ? "polygon" : "polyline";
  return <Shape points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" />;
}

export function FuturesConeBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent, favored = STATUS_TONES.positive;
  const outerFirst = [...layout.rings].reverse();
  const tones = rampColors(accent, layout.rings.length, { ...RAMP, theme });
  const toneOf = (ring) => tones[layout.rings.length - 1 - ring.index];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const preferredFill = mixHex(favored, theme.colors.surface, PREFERRED.wash);
  const lit = theme.mode !== "dark";
  const { axis, preferred } = layout;
  return <g>
    {outerFirst.map((ring) => <StyleShape key={ring.index} points={ring.side.points} color={prismFaceFills(toneOf(ring), theme).left} treatment={paint} radius={0} light="upright" />)}
    {preferred && <g opacity={PREFERRED.veil}>
      <StyleShape points={preferred.side.points} color={preferredFill} treatment={paint} radius={0} light="upright" />
    </g>}
    {preferred && [preferred.side.points[1], preferred.side.points.at(-1)].map((point, index) => (
      <Connector key={index} x1={layout.apex[0]} y1={layout.apex[1]} x2={point[0]} y2={point[1]} color={accentShade(favored, theme)} lineWidth={1} dash="dashed" />
    ))}
    {outerFirst.map((ring) => <StyleShape key={ring.index} points={ring.cap} color={prismFaceFills(toneOf(ring), theme).top} treatment={paint} radius={0} />)}
    {lit && outerFirst.map((ring) => <Rim key={ring.index} points={ring.cap} color={theme.colors.surface} closed />)}
    {preferred && <g>
      <StyleShape points={preferred.cap} color={prismFaceFills(favored, theme).top} treatment={paint} radius={0} />
      <Rim points={preferred.cap} color={accentShade(favored, theme)} width={PREFERRED.edge} opacity={1} closed />
    </g>}
    <Marker x={layout.apex[0]} y={layout.apex[1]} size={AXIS.marker} color={accent} />

    <Connector x1={layout.apex[0]} y1={layout.apex[1] + markerExtent(AXIS.marker)} x2={axis.now} y2={axis.y - markerExtent(AXIS.marker)} dash="dashed" lineWidth={1} />
    <Connector x1={axis.horizon} y1={layout.center[1] + layout.rings.at(-1).r} x2={axis.horizon} y2={axis.y - markerExtent(AXIS.marker)} dash="dashed" lineWidth={1} />
    <Connector x1={axis.from} y1={axis.y} x2={axis.to} y2={axis.y} head />
    <Marker x={axis.now} y={axis.y} size={AXIS.marker} color={accent} />
    <Marker x={axis.horizon} y={axis.y} size={AXIS.marker} color={accent} />
    {["start", "end"].map((key) => <Pill key={key} pill={axis[key].pill} x={axis[key].x} y={axis[key].y} color={accent} />)}
    <Pill pill={axis.note.pill} x={axis.note.x} y={axis.note.y} color={theme.colors.muted} variant="outline" />

    {layout.labels.map((label) => <Connector key={label.key} x1={label.from[0]} y1={label.from[1]} x2={label.to[0]} y2={label.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.key} cx={label.from[0]} cy={label.from[1]} r={LEADER.dot} fill={label.key === "preferred" ? accentShade(favored, theme) : theme.colors.strong} />)}
    {layout.labels.map((label) => {
      const color = label.key === "preferred" ? favored : tones[layout.rings.length - 1 - label.key];
      return <g key={label.key}>
        {label.number
          ? <Badge label={label.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={color} variant="solid" />
          : <Badge icon="tabler:star" size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={color} variant="solid" />}
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} textColor={label.key === "preferred" ? accentShade(favored, theme) : theme.colors.strong} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
