import React from "react";
import {
  englishLabels,
  CONNECTOR_LABEL, Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, measureLines, mixHex, prismFaceFills,
  roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks along the pitch from its near side, slightly from the right and above: each unit of depth (v) recedes
// shear px right and squash px up.
const VIEW = Object.freeze({ shear: 0.6, squash: 0.32 });
// The value domain spans at least length px of pitch (never more than maxLength), with turf running on past each end;
// the pitch is width deep, its touchline inset from the edge; the wall holds tick values with wallPad above and below.
const PITCH = Object.freeze({ length: 600, maxLength: 920, runOut: 30, width: 136, inset: 6, wallPad: 4, tickGap: 18, ticks: 5, tint: 0.4, stripe: 0.14, line: 0.9, gap: 0.3 });
// A goal's posts are post px square and height tall, standing near and far across the pitch; its net reaches netTop
// back at the crossbar's height dropped to netDrop of it, and netBase back on the floor. Neighbouring goals stand at
// least minGap px apart. Earlier revisions fade from the first to the last opacity.
const GOAL = Object.freeze({ post: 6, height: 66, near: 22, far: 114, netTop: 18, netBase: 40, netDrop: 0.78, mesh: 3, minGap: 76, net: 0.55 });
const GHOST = Object.freeze({ first: 0.3, last: 0.5 });
// Shift arcs leave lift px above the crossbars, rising rise px, and step px higher for each arc they would overlap.
const ARC = Object.freeze({ lift: 6, rise: 26, step: 22, line: 1.5 });
// The ball's radius, how far into the pitch it sits, the radius of its floor shadow and of its pentagon patches.
const BALL = Object.freeze({ radius: 11, depth: 18, shadow: 13, patch: 3.8, ring: 9.6, shadowSegments: 24 });
// Label columns sit drop px below the pitch, width wide and at least gap apart; their lines stack textGap apart.
const COLUMN = Object.freeze({ width: 128, gap: 14, drop: 26, textGap: 2, dot: 2.5 });

const projection = (origin) => ([u, v, z]) => [roundCoordinate(origin.x + u + v * VIEW.shear), roundCoordinate(origin.y - z - v * VIEW.squash)];

// The value scale and the pitch length that keeps every pair of distinct targets minGap apart, and whether that fits.
export function pitchScale(targets, actual) {
  const scale = valueScale([...targets, actual], { ticks: PITCH.ticks });
  const positions = [...new Set(targets)].map(scale.position).sort((a, b) => a - b);
  const closest = Math.min(...positions.slice(1).map((position, index) => position - positions[index]));
  const length = Math.ceil(Math.max(PITCH.length, GOAL.minGap / closest));
  return { scale, length, fits: length <= PITCH.maxLength };
}

// Greedy arc levels: each arc takes the lowest level where it overlaps no earlier arc's span (shared ends allowed).
function arcLevels(spans) {
  const levels = [];
  return spans.map(([left, right]) => {
    let level = 0;
    while ((levels[level] ?? []).some(([a, b]) => left < b - 1 && right > a + 1)) level += 1;
    (levels[level] ??= []).push([left, right]);
    return level;
  });
}

function pentagon(cx, cy, radius, turn) {
  return Array.from({ length: 5 }, (_, index) => {
    const angle = turn + (index * 2 * Math.PI) / 5;
    return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(cy + radius * Math.sin(angle))];
  });
}

const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

function goalGeometry(project, u0) {
  const half = GOAL.post / 2, top = GOAL.height + GOAL.post;
  const front = u0 + half, back = front + GOAL.netBase, bend = front + GOAL.netTop, bendZ = GOAL.height * GOAL.netDrop;
  const nearV = GOAL.near + half, farV = GOAL.far - half, barZ = GOAL.height + half;
  const roofZ = (u) => (u <= bend ? barZ + ((bendZ - barZ) * (u - front)) / (bend - front) : (bendZ * (back - u)) / (back - bend));
  const meshU = Array.from({ length: GOAL.mesh }, (_, index) => front + ((back - front) * (index + 1)) / (GOAL.mesh + 1));
  const meshV = Array.from({ length: GOAL.mesh }, (_, index) => nearV + ((farV - nearV) * (index + 1)) / (GOAL.mesh + 1));
  const side = (v) => [[front, v, 0], [front, v, barZ], [bend, v, bendZ], [back, v, 0]].map(project);
  const net = {
    far: side(farV),
    back: [[bend, nearV, bendZ], [bend, farV, bendZ], [back, farV, 0], [back, nearV, 0]].map(project),
    roof: [[front, nearV, barZ], [front, farV, barZ], [bend, farV, bendZ], [bend, nearV, bendZ]].map(project),
    near: side(nearV),
    mesh: [
      ...[nearV, farV].flatMap((v) => meshU.map((u) => [[u, v, 0], [u, v, roofZ(u)]].map(project))),
      ...meshV.map((v) => [[front, v, barZ], [bend, v, bendZ], [back, v, 0]].map(project)),
    ],
  };
  return {
    net,
    farPost: extrusionFaces(project, [rect(u0 - half, u0 + half, GOAL.far - GOAL.post, GOAL.far)], 0, top),
    crossbar: extrusionFaces(project, [rect(u0 - half, u0 + half, GOAL.near + GOAL.post, GOAL.far - GOAL.post)], GOAL.height, GOAL.post),
    nearPost: extrusionFaces(project, [rect(u0 - half, u0 + half, GOAL.near, GOAL.near + GOAL.post)], 0, top),
    line: [[u0, PITCH.inset, 0], [u0, PITCH.width - PITCH.inset, 0]].map(project),
    anchor: project([u0, (GOAL.near + GOAL.far) / 2, top]),
  };
}

const facePoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

export function layoutGoalpostPitch({ revisions, value, currentLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const style = styleText(options);
  const targets = revisions.map((revision) => revision.target);
  const { scale, length: goalLength } = pitchScale(targets, value);
  const shifts = targets.slice(1).map((target, index) => sumAmounts([target, -targets[index]]));
  const current = targets.at(-1), gap = sumAmounts([current, -value]);
  const format = amountFormatter([...targets, value, ...shifts, gap], { prefix, suffix }, localize.language);
  const signed = (amount) => (amount > 0 ? `+${format(amount)}` : format(amount));

  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const tickTexts = scale.ticks.map((tick) => measureLines([tickFormat(tick)], { style: TYPE_SCALE.smallStrong, measureText }));
  const tickWidth = Math.max(...tickTexts.map((text) => text.width));
  const length = Math.ceil(Math.max(goalLength, scale.minimumLength(tickTexts.map((text) => text.width), PITCH.tickGap)));
  const runOut = Math.ceil(Math.max(PITCH.runOut, tickWidth / 2 + PITCH.inset, GOAL.post / 2 + GOAL.netBase + PITCH.inset));
  const thickness = evenCeil(Math.max(...tickTexts.map((text) => text.height)) + PITCH.wallPad * 2);
  const at = (amount) => scale.position(amount) * length;

  const columnText = (lines) => {
    const blocks = lines.map(([text, textStyle]) => wrapLines(text, { style: textStyle, maxWidth: COLUMN.width, wordCap: Infinity, measureText }));
    return {
      blocks, width: Math.max(COLUMN.width, ...blocks.map((block) => block.width)),
      height: blocks.reduce((sum, block) => sum + block.height, 0) + COLUMN.textGap * (blocks.length - 1),
    };
  };
  const relation = gap > 0 ? localize("{0} below current target", [format(gap)]) : gap < 0 ? localize("{0} above current target", [format(-gap)]) : localize("On current target");
  const columns = [
    ...revisions.map((revision, index) => ({
      key: `revision-${index}`, u: at(revision.target), current: index === revisions.length - 1,
      text: columnText([[revision.date, TYPE_SCALE.smallStrong], [format(revision.target), style.title], [revision.description, TYPE_SCALE.small]]),
    })),
    { key: "actual", u: at(value), actual: true, text: columnText([[currentLabel, TYPE_SCALE.smallStrong], [format(value), style.title], [relation, TYPE_SCALE.small]]) },
  ];
  const arcTexts = shifts.map((shift) => wrapLines(signed(shift), { style: TYPE_SCALE.smallStrong, maxWidth: COLUMN.width, wordCap: Infinity, measureText }));

  const build = (origin) => {
    const project = projection(origin);
    const floor = (u0, u1, v0 = PITCH.inset, v1 = PITCH.width - PITCH.inset) => [[u0, v0, 0], [u1, v0, 0], [u1, v1, 0], [u0, v1, 0]].map(project);
    const slab = extrusionFaces(project, [rect(-runOut, length + runOut, 0, PITCH.width)], -thickness, thickness);
    const ticks = scale.ticks.map((tick, index) => {
      const u = at(tick), [x] = project([u, 0, 0]), [, wallY] = project([u, 0, -thickness / 2]);
      return { value: tick, text: tickTexts[index], x, y: roundCoordinate(wallY - tickTexts[index].height / 2), line: [[u, PITCH.inset, 0], [u, PITCH.width - PITCH.inset, 0]].map(project) };
    });
    const stripes = scale.ticks.slice(1).map((tick, index) => (index % 2 ? null : floor(at(scale.ticks[index]), at(tick), 0, PITCH.width))).filter(Boolean);
    const goals = revisions.map((revision, index) => ({ index, ...goalGeometry(project, at(revision.target)) }));
    const anchorY = goals[0].anchor[1] - ARC.lift;
    const spans = shifts.map((_, index) => [goals[index].anchor[0], goals[index + 1].anchor[0]].sort((a, b) => a - b));
    const levels = arcLevels(spans);
    const arcs = shifts.map((shift, index) => {
      const [left, right] = spans[index], rise = ARC.rise + levels[index] * ARC.step, chord = right - left;
      const radius = (chord * chord) / 4 / rise / 2 + rise / 2, cx = (left + right) / 2, cy = anchorY - rise + radius;
      const angle = (Math.atan2(left - cx, cy - anchorY) * 180) / Math.PI;
      const text = arcTexts[index], reach = rise > radius ? radius : chord / 2;
      return {
        index, shift, text, arc: { cx: roundCoordinate(cx), cy: roundCoordinate(cy), radius: roundCoordinate(radius), start: roundCoordinate(angle), end: roundCoordinate(-angle) },
        bounds: [[cx - reach - text.width / 2, anchorY - rise - text.height / 2 - CONNECTOR_LABEL.paddingY], [cx + reach + text.width / 2, anchorY]],
      };
    });
    const ballU = at(value), [ballX, ballY] = project([ballU, BALL.depth, BALL.radius]);
    const ball = {
      x: ballX, y: ballY,
      shadow: Array.from({ length: BALL.shadowSegments }, (_, index) => {
        const angle = (index * 2 * Math.PI) / BALL.shadowSegments;
        return project([ballU + BALL.shadow * Math.cos(angle), BALL.depth + BALL.shadow * Math.sin(angle), 0]);
      }),
      patches: [pentagon(ballX - 1, ballY - 1, BALL.patch, -Math.PI / 2), ...Array.from({ length: 5 }, (_, index) => {
        const angle = -Math.PI / 2 + Math.PI / 5 + (index * 2 * Math.PI) / 5;
        return pentagon(ballX - 1 + BALL.ring * Math.cos(angle), ballY - 1 + BALL.ring * Math.sin(angle), BALL.patch, angle);
      })],
    };
    const gapStrip = gap === 0 ? null : floor(Math.min(ballU, at(current)), Math.max(ballU, at(current)));

    const wallBottom = project([0, 0, -thickness])[1];
    const centers = columns.map((column) => project([column.u, 0, -thickness])[0]);
    const labels = columns.map(({ text }, index) => ({ center: centers[index], height: text.width }));
    const totalWidth = labels.reduce((sum, label) => sum + label.height, 0);
    const lefts = spreadLabels(labels, { top: Math.min(...centers) - totalWidth, gap: COLUMN.gap });
    const top = roundCoordinate(wallBottom + COLUMN.drop);
    const placed = columns.map((column, index) => {
      const x = roundCoordinate(lefts[index] + column.text.width / 2);
      return { ...column, x, top, leader: { from: [centers[index], wallBottom], to: [x, top - COLUMN.textGap * 2] } };
    });

    const points = [
      ...facePoints(slab), ...arcs.flatMap((arc) => arc.bounds),
      ...goals.flatMap((goal) => [...facePoints(goal.farPost), ...facePoints(goal.nearPost), ...goal.net.back, ...goal.net.near]),
      [ballX - BALL.radius, ballY - BALL.radius], [ballX + BALL.radius, ballY + BALL.radius],
      ...placed.flatMap((column) => [[column.x - column.text.width / 2, column.top], [column.x + column.text.width / 2, column.top + column.text.height]]),
    ];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxX: Math.max(...points.map(([x]) => x)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { slab, ticks, stripes, goals, arcs, ball, gapStrip, columns: placed, bounds, touchline: floor(-runOut + PITCH.inset, length + runOut - PITCH.inset) };
  };

  const draft = build({ x: 0, y: 0 }).bounds;
  const drawn = build({ x: Math.ceil(padding - draft.minX), y: Math.ceil(padding - draft.minY) });
  return { ...drawn, width: evenCeil(drawn.bounds.maxX + padding), height: evenCeil(drawn.bounds.maxY + padding) };
}

const polygonPoints = (points) => points.map((point) => point.join(",")).join(" ");

function Goal({ goal, opacity, treatment, ink, post }) {
  const theme = useTheme();
  const netPanel = (points) => <polygon points={polygonPoints(points)} fill={theme.colors.surface} fillOpacity={GOAL.net} stroke={ink} strokeWidth={1} strokeOpacity={0.7} strokeLinejoin="round" />;
  return <g opacity={opacity}>
    {netPanel(goal.net.far)}
    {netPanel(goal.net.back)}
    <StyleSolid faces={goal.farPost} color={post} treatment={treatment} />
    {netPanel(goal.net.roof)}
    {goal.net.mesh.map((line, index) => <polyline key={index} points={polygonPoints(line)} fill="none" stroke={ink} strokeWidth={0.75} strokeOpacity={0.45} />)}
    <StyleSolid faces={goal.crossbar} color={post} treatment={treatment} />
    {netPanel(goal.net.near)}
    <StyleSolid faces={goal.nearPost} color={post} treatment={treatment} />
  </g>;
}

export function GoalpostPitchBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const turf = mixHex(accent, theme.colors.surface, PITCH.tint), fills = prismFaceFills(turf, theme);
  const stripe = mixHex(fills.top, turf, PITCH.stripe), chalk = theme.colors.surface, arcInk = accentShade(accent, theme);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ghosts = layout.goals.length - 1;
  const ghostOpacity = (index) => (ghosts <= 1 ? GHOST.last : GHOST.first + ((GHOST.last - GHOST.first) * index) / (ghosts - 1));
  const clip = scopedId("goalpost-ball", [layout.ball.x, layout.ball.y]);
  const order = [...layout.goals.slice(0, -1)].sort((a, b) => a.anchor[0] - b.anchor[0]);
  const current = layout.goals.at(-1);
  return <g>
    <StyleSolid faces={layout.slab} color={turf} treatment={treatment} labels={{ right: <g>{layout.ticks.map((tick) => <TextLines key={tick.value} textLines={tick.text} x={tick.x} y={tick.y} anchor="middle" />)}</g> }} />
    {layout.stripes.map((points, index) => <polygon key={index} points={polygonPoints(points)} fill={stripe} />)}
    {layout.gapStrip && <polygon points={polygonPoints(layout.gapStrip)} fill={accent} fillOpacity={PITCH.gap} />}
    <polygon points={polygonPoints(layout.touchline)} fill="none" stroke={chalk} strokeOpacity={PITCH.line} strokeWidth={1.5} strokeLinejoin="round" />
    {layout.ticks.map((tick) => <Connector key={tick.value} x1={tick.line[0][0]} y1={tick.line[0][1]} x2={tick.line[1][0]} y2={tick.line[1][1]} color={chalk} lineWidth={1} lineOpacity={PITCH.line} />)}
    {layout.goals.map((goal) => <Connector key={goal.index} x1={goal.line[0][0]} y1={goal.line[0][1]} x2={goal.line[1][0]} y2={goal.line[1][1]} color={chalk} lineWidth={goal === current ? 2.5 : 1.5} dash={goal === current ? undefined : "dashed"} />)}
    {order.map((goal) => <Goal key={goal.index} goal={goal} opacity={ghostOpacity(goal.index)} treatment={treatment} ink={theme.colors.muted} post={theme.colors.muted} />)}
    <Goal goal={current} opacity={1} treatment={treatment} ink={arcInk} post={arcInk} />
    {layout.arcs.map((arc) => <Connector key={arc.index} route="arc" arc={arc.arc} color={arcInk} lineWidth={ARC.line} head={arc.shift > 0} startHead={arc.shift < 0} label={arc.text} textColor={arcInk} />)}
    <SolidShadow points={layout.ball.shadow} kind="contact" />
    <defs><clipPath id={clip}><circle cx={layout.ball.x} cy={layout.ball.y} r={BALL.radius} /></clipPath></defs>
    <circle cx={layout.ball.x} cy={layout.ball.y} r={BALL.radius} fill={theme.colors.surface} />
    <g clipPath={`url(#${clip})`}>{layout.ball.patches.map((points, index) => <polygon key={index} points={polygonPoints(points)} fill={theme.colors.strong} />)}</g>
    <circle cx={layout.ball.x} cy={layout.ball.y} r={BALL.radius} fill="none" stroke={theme.colors.strong} strokeWidth={1} />
    {layout.columns.map((column) => <g key={column.key}>
      <Connector x1={column.leader.from[0]} y1={column.leader.from[1]} x2={column.leader.to[0]} y2={column.leader.to[1]} color={theme.colors.muted} lineWidth={1} />
      <circle cx={column.leader.from[0]} cy={column.leader.from[1]} r={COLUMN.dot} fill={theme.colors.muted} />
      {column.text.blocks.map((block, index) => {
        const y = column.top + column.text.blocks.slice(0, index).reduce((sum, previous) => sum + previous.height + COLUMN.textGap, 0);
        const color = index === 2 ? theme.colors.muted : index === 1 ? theme.colors.strong : column.current || column.actual ? arcInk : theme.colors.muted;
        return <TextLines key={index} textLines={block} x={column.x} y={y} anchor="middle" textColor={color} />;
      })}
    </g>)}
  </g>;
}
