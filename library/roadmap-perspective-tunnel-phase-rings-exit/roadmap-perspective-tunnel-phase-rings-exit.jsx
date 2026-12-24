import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Pill, SOLID_FACE_RADIUS, StyleShape, TYPE_SCALE, TextFitError, TextLines, countShareText, evenCeil, markerExtent, measureBadgeLabel,
  measurePill, mixHex, prismFaceFills, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, sumAmounts, textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Pixels per world unit at the mouth (depth 1), where the eye stands across and up from the tunnel's axis, and how large
// the exit appears beside the mouth, which sets the tunnel's total depth.
const VIEW = Object.freeze({ focal: 190, eyeX: -0.12, eyeY: -0.12, exitScale: 0.4 });
// Cross-section in world units: floor and arch spring heights, the first ring's half width (also the arch radius), how
// far each later ring steps in at its joint, the lining's thickness at the mouth, and samples per arch.
const TUNNEL = Object.freeze({ floor: -1, spring: 0.15, halfWidth: 1, step: 0.03, lining: 0.3, arcSegments: 28 });
// Lit rings mix the accent and dim rings the muted ink this far toward the surface; the roof darkens by roof, the mouth's
// lining stays neutral at lining, and the exit's light deepens toward the accent by exit at its foot.
const SHADE = Object.freeze({ lit: 0.5, dim: 0.42, roof: 0.14, lining: 0.62, exit: 0.16 });
// Labels stand gap px beyond the mouth, leading to a wall point anchorY high at each ring's middle depth: a numbered
// badge, then the title and duration textGap past it, spread at least spread apart.
const LABEL = Object.freeze({ gap: 34, badge: "sm", textGap: 8, text: 150, lineGap: 2, spread: 12, dot: 3, anchorY: -0.35 });
// The exit's text keeps inset (share of the half width) off the walls, floorInset off the floor, rises at most archRise of
// the radius into the arch (where the arch is still wider than the text), with gap between its two blocks.
const EXIT = Object.freeze({ inset: 0.18, floorInset: 0.12, archRise: 0.55, gap: 4 });
// The track along the floor's center runs from the elapsed pill, pillGap px below the mouth, to the floor marker.
const TRACK = Object.freeze({ width: 2, pillGap: 12, marker: "md", pill: "sm" });

const DEPTH = 1 / VIEW.exitScale - 1;

const perspective = ([left, top]) => ([x, y, z]) => [left + (VIEW.focal * (x - VIEW.eyeX)) / z, top - (VIEW.focal * (y - VIEW.eyeY)) / z];

// The tunnel's inner outline at depth z for a ring of half width w: up the left wall, over the arch, down the right wall.
function crossSection(width, z) {
  const arc = Array.from({ length: TUNNEL.arcSegments + 1 }, (_, index) => {
    const angle = Math.PI * (1 - index / TUNNEL.arcSegments);
    return [width * Math.cos(angle), TUNNEL.spring + width * Math.sin(angle), z];
  });
  return [[-width, TUNNEL.floor, z], ...arc, [width, TUNNEL.floor, z]];
}

const archOf = (width, z) => crossSection(width, z).slice(1, -1);

// The inner faces of one ring between two depths.
function ringFaces(width, near, far) {
  const { floor, spring } = TUNNEL;
  return {
    roof: [...archOf(width, near), ...archOf(width, far).reverse()],
    left: [[-width, floor, near], [-width, spring, near], [-width, spring, far], [-width, floor, far]],
    right: [[width, floor, near], [width, spring, near], [width, spring, far], [width, floor, far]],
    floor: [[-width, floor, near], [width, floor, near], [width, floor, far], [-width, floor, far]],
  };
}

// The arch-shaped face at depth z between an outer and an inner outline, open at the floor: a joint or the mouth's lining.
const jointFace = (outer, inner, z) => [...crossSection(outer, z), ...crossSection(inner, z).reverse()];

const roundPoint = (point) => point.map(roundCoordinate);

function boundsOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

export function layoutPerspectiveTunnel({ phases, elapsed, goal, durationUnit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const total = sumAmounts(phases.map((phase) => phase.duration));
  const depthOf = (time) => 1 + (DEPTH * time) / total;
  const exitDepth = depthOf(total);
  const starts = phases.map((_, index) => sumAmounts([0, ...phases.slice(0, index).map((phase) => phase.duration)]));
  const exitScale = VIEW.focal / exitDepth;
  const minimumExitWidth = TUNNEL.halfWidth - TUNNEL.step * (phases.length - 1);
  const goalWidth = wordFitWidth(goal, TYPE_SCALE.small, { maxWidth: 2 * minimumExitWidth * (1 - EXIT.inset) * exitScale, wordCap: Infinity, measureText });
  const widening = Math.max(0, goalWidth / (2 * (1 - EXIT.inset) * exitScale) - minimumExitWidth);
  const widthOf = (index) => TUNNEL.halfWidth + widening - TUNNEL.step * index;
  const current = phases.findIndex((phase, index) => elapsed >= starts[index] && elapsed < starts[index] + phase.duration);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;

  const texts = phases.map((phase, index) => {
    const title = wrapLines(phase.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const duration = wrapLines(`${phase.duration} ${durationUnit}`, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const textHeight = title.height + LABEL.lineGap + duration.height;
    return {
      title, duration, textHeight, height: Math.max(badgeSize, textHeight), width: Math.ceil(Math.max(title.width, duration.width)),
      number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
    };
  });
  const exitWidth = widthOf(phases.length - 1);
  const exitTextWidth = 2 * exitWidth * (1 - EXIT.inset) * exitScale;
  const exitTextHeight = (TUNNEL.spring + EXIT.archRise * exitWidth - TUNNEL.floor - EXIT.floorInset) * exitScale;
  const share = wrapLines(countShareText(elapsed, total, localize.language), { style: style.title, maxWidth: exitTextWidth, measureText });
  const goalText = wrapLines(goal, { style: TYPE_SCALE.small, maxWidth: exitTextWidth, measureText });
  if (Math.max(share.width, goalText.width) > exitTextWidth) throw new TextFitError(`The goal needs ${Math.ceil(goalText.width)}px across the exit; it has ${Math.floor(exitTextWidth)}px`);
  if (share.height + EXIT.gap + goalText.height > exitTextHeight) throw new TextFitError(`The goal needs ${Math.ceil(share.height + EXIT.gap + goalText.height)}px of height in the exit; it has ${Math.floor(exitTextHeight)}px`);
  const pill = measurePill(`${elapsed} / ${total} ${durationUnit}`, { size: TRACK.pill, measureText });

  const build = (origin) => {
    const project = perspective(origin);
    const projected = (points) => points.map((point) => roundPoint(project(point)));
    const faces = (width, near, far) => Object.fromEntries(Object.entries(ringFaces(width, near, far)).map(([part, points]) => [part, projected(points)]));

    // Each ring as its lit span (up to the elapsed time) and its dim span, farthest first so nearer faces paint over.
    const rings = phases.map((phase, index) => {
      const start = starts[index], end = start + phase.duration, width = widthOf(index);
      const spans = [
        ...(elapsed < end ? [{ lit: false, near: depthOf(Math.max(start, elapsed)), far: depthOf(end) }] : []),
        ...(elapsed > start ? [{ lit: true, near: depthOf(start), far: depthOf(Math.min(end, elapsed)) }] : []),
      ].map((span) => ({ lit: span.lit, faces: faces(width, span.near, span.far) }));
      const joint = index === 0
        ? { lit: undefined, points: projected(jointFace(widthOf(0) + TUNNEL.lining, widthOf(0), 1)) }
        : { lit: elapsed > start, points: projected(jointFace(widthOf(index - 1), width, depthOf(start))) };
      const seam = index === 0 ? undefined : projected([[-widthOf(index - 1), TUNNEL.floor, depthOf(start)], [widthOf(index - 1), TUNNEL.floor, depthOf(start)]]);
      const side = index % 2 === 0 ? -1 : 1;
      const anchor = roundPoint(project([side * width, LABEL.anchorY, (depthOf(start) + depthOf(end)) / 2]));
      return { index, spans, joint, seam, side, anchor };
    });

    const mouth = boundsOf(rings[0].joint.points);
    const labels = [-1, 1].flatMap((sign) => {
      const members = rings.filter((ring) => ring.side === sign);
      const tops = spreadLabels(members.map((ring) => ({ center: ring.anchor[1], height: texts[ring.index].height })), { top: mouth.minY, gap: LABEL.spread });
      return members.map((ring, order) => {
        const text = texts[ring.index], y = tops[order] + text.height / 2;
        const badgeX = sign < 0 ? mouth.minX - LABEL.gap - badgeSize : mouth.maxX + LABEL.gap;
        const textX = sign < 0 ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
        return {
          index: ring.index, text, anchor: sign < 0 ? "end" : "start", lit: elapsed > starts[ring.index],
          leader: { from: ring.anchor, to: [roundCoordinate(sign < 0 ? badgeX + badgeSize : badgeX), roundCoordinate(y)] },
          badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX), titleY: roundCoordinate(y - text.textHeight / 2),
          box: { left: sign < 0 ? textX - text.width : badgeX, right: sign < 0 ? badgeX + badgeSize : textX + text.width, top: y - text.height / 2, bottom: y + text.height / 2 },
        };
      });
    });

    const exit = projected(crossSection(exitWidth, exitDepth));
    const exitFoot = project([0, TUNNEL.floor + EXIT.floorInset, exitDepth]);
    const textTop = exitFoot[1] - exitTextHeight / 2 - (share.height + EXIT.gap + goalText.height) / 2;
    const progressWidth = current < 0 ? undefined : widthOf(current);
    const progressRing = current >= 0 && elapsed > starts[current] ? projected(crossSection(progressWidth, depthOf(elapsed))) : undefined;

    const mouthFloor = project([0, TUNNEL.floor, 1]), exitFloor = project([0, TUNNEL.floor, exitDepth]), marker = roundPoint(project([0, TUNNEL.floor, depthOf(elapsed)]));
    const along = Math.hypot(mouthFloor[0] - exitFloor[0], mouthFloor[1] - exitFloor[1]);
    const direction = [(mouthFloor[0] - exitFloor[0]) / along, (mouthFloor[1] - exitFloor[1]) / along];
    const reach = TRACK.pillGap / direction[1];
    const pillTop = [mouthFloor[0] + direction[0] * reach, mouthFloor[1] + TRACK.pillGap];
    const pillBox = { x: roundCoordinate(pillTop[0] - pill.width / 2), y: roundCoordinate(pillTop[1]) };

    const markerReach = markerExtent(TRACK.marker);
    const points = [
      ...rings[0].joint.points,
      ...labels.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]),
      [pillBox.x, pillBox.y], [pillBox.x + pill.width, pillBox.y + pill.height],
      [marker[0] - markerReach, marker[1] - markerReach], [marker[0] + markerReach, marker[1] + markerReach],
    ];
    return {
      bounds: boundsOf(points), rings, labels, exit, progressRing, pill, pillBox,
      track: { from: roundPoint(pillTop), marker, to: roundPoint(exitFloor) },
      exitText: { share, goal: goalText, x: roundCoordinate(exitFoot[0]), y: roundCoordinate(textTop) },
    };
  };

  const draft = build([0, 0]).bounds;
  const placed = build([padding - draft.minX, padding - draft.minY]);
  return { ...placed, width: evenCeil(placed.bounds.maxX + padding), height: evenCeil(placed.bounds.maxY + padding) };
}

function RingFaces({ faces, base, paint }) {
  const theme = useTheme(), fills = prismFaceFills(base, theme);
  return <g>
    <StyleShape points={faces.roof} color={mixHex(base, theme.colors.strong, SHADE.roof)} treatment={paint} radius={SOLID_FACE_RADIUS} light="round" />
    <StyleShape points={faces.left} color={fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={faces.right} color={fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={faces.floor} color={fills.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
  </g>;
}

export function PerspectiveTunnelBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const base = (lit) => (lit ? mixHex(accent, theme.colors.surface, SHADE.lit) : mixHex(theme.colors.muted, theme.colors.surface, SHADE.dim));
  const lining = mixHex(theme.colors.muted, theme.colors.surface, SHADE.lining);
  const light = theme.mode === "dark" ? theme.colors.strong : theme.colors.surface, foot = mixHex(light, accent, SHADE.exit), ink = textOn(foot);
  const exitId = scopedId("tunnel-exit", [light, foot]);
  const { exitText, track } = layout;
  return <g>
    <defs>
      <linearGradient id={exitId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="1" stopColor={foot} />
      </linearGradient>
    </defs>
    <polygon points={layout.exit.map((point) => point.join(",")).join(" ")} fill={`url(#${exitId})`} />
    {[...layout.rings].reverse().map((ring) => <g key={ring.index}>
      {ring.spans.map((span) => <RingFaces key={String(span.lit)} faces={span.faces} base={base(span.lit)} paint={paint} />)}
      {ring.seam && <Connector x1={ring.seam[0][0]} y1={ring.seam[0][1]} x2={ring.seam[1][0]} y2={ring.seam[1][1]} color={theme.colors.edge} lineWidth={1} />}
      <StyleShape points={ring.joint.points} color={ring.joint.lit === undefined ? lining : prismFaceFills(base(ring.joint.lit), theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} />
    </g>)}
    {layout.progressRing && <polyline points={layout.progressRing.map((point) => point.join(",")).join(" ")} fill="none" stroke={accent} strokeWidth={1.5} strokeLinejoin="round" />}
    <TextLines textLines={exitText.share} x={exitText.x} y={exitText.y} anchor="middle" textColor={ink} />
    <TextLines textLines={exitText.goal} x={exitText.x} y={exitText.y + exitText.share.height + EXIT.gap} anchor="middle" textColor={ink} />
    <Connector x1={track.marker[0]} y1={track.marker[1]} x2={track.to[0]} y2={track.to[1]} color={theme.colors.muted} lineWidth={1} dash="dashed" />
    <Connector x1={track.from[0]} y1={track.from[1]} x2={track.marker[0]} y2={track.marker[1]} color={accent} lineWidth={TRACK.width} />
    <Marker x={track.marker[0]} y={track.marker[1]} size={TRACK.marker} color={accent} />
    <Pill pill={layout.pill} x={layout.pillBox.x} y={layout.pillBox.y} color={accent} />
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.body} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.body} />
      <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={label.lit ? accent : theme.colors.muted} variant={label.lit ? "solid" : "tint"} />
      <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={theme.colors.strong} />
      <TextLines textLines={label.text.duration} x={label.textX} y={label.titleY + label.text.title.height + LABEL.lineGap} anchor={label.anchor} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
