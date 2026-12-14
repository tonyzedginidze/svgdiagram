import React from "react";
import {
  Badge, TYPE_SCALE, TextLines, TitleBlock, badgeDimensions, evenCeil, itemColors, mixHex, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The woven loops: band is each loop's band width, gap the ground-colored clearance where one band passes over another
// and between a hooked tip and the far band of the loop it hooks, headPad the room between a head's badge and the end
// of its loop's opening, and handedness spreads crossings at least this many band widths apart along one band.
const LOOP = Object.freeze({ band: 18, gap: 4, headPad: 12, crossingSpread: 2.5, searchStep: 2, widthSearch: 96, openingSearch: 240 });
// Probe density: points per semicircle when sampling loop outlines for crossings and clearances.
const PROBE = Object.freeze({ arcSteps: 72, edgeSteps: 24 });
// The goal in the central opening: its wrap width, long-word allowance and clearance from the opening's edges.
const CENTER = Object.freeze({ maxWidth: 124, pad: 14 });
// Each part's caption beside its loop head: wrap width, long-word allowance, distance from the head and clearance from
// every other loop.
const CAPTION = Object.freeze({ maxWidth: 156, gap: 14, clearance: 12, descriptionGap: 4 });
// Body edge allowance and the share by which a loop's color moves toward the card surface.
const BODY = Object.freeze({ margin: styleGeometry({ spacing: "compact" }).padding, fillMix: 0.22 });

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const scale = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function pointSegmentDistance(p, a, b) {
  const ab = sub(b, a), lengthSquared = dot(ab, ab), k = lengthSquared ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / lengthSquared)) : 0;
  return distance(p, add(a, scale(ab, k)));
}

function segmentIntersection(a, b, c, d) {
  const r = sub(b, a), s = sub(d, c), denominator = cross(r, s);
  if (Math.abs(denominator) < 1e-12) return null;
  const k = cross(sub(c, a), s) / denominator, m = cross(sub(c, a), r) / denominator;
  return k >= 0 && k < 1 && m >= 0 && m < 1 ? { point: add(a, scale(r, k)), angle: Math.acos(Math.min(1, Math.abs(dot(r, s)) / (Math.hypot(...r) * Math.hypot(...s)))) } : null;
}

function segmentDistance(a, b, c, d) {
  if (segmentIntersection(a, b, c, d)) return 0;
  return Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d), pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b));
}

function boxSegmentDistance(box, a, b) {
  const inside = (p) => p[0] >= box.left && p[0] <= box.right && p[1] >= box.top && p[1] <= box.bottom;
  if (inside(a) || inside(b)) return 0;
  const corners = [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
  return Math.min(...corners.map((corner, index) => segmentDistance(a, b, corner, corners[(index + 1) % 4])));
}

const boxesTouch = (a, b, clearance) => a.left < b.right + clearance && b.left < a.right + clearance && a.top < b.bottom + clearance && b.top < a.bottom + clearance;

// A stadium outline from its tip end (a) to its far end (b): around b's semicircle, then a's.
function capsuleOutline(a, b, radius) {
  const along = scale(sub(b, a), 1 / distance(a, b)), normal = [-along[1], along[0]], points = [];
  const side = (from, to) => { for (let step = 0; step < PROBE.edgeSteps; step++) points.push(add(from, scale(sub(to, from), step / PROBE.edgeSteps))); };
  const cap = (center, sign) => { for (let step = 0; step <= PROBE.arcSteps; step++) { const angle = (Math.PI * step) / PROBE.arcSteps; points.push(add(center, scale(add(scale(normal, Math.cos(angle)), scale(along, Math.sin(angle))), sign * radius))); } };
  side(add(a, scale(normal, radius)), add(b, scale(normal, radius)));
  cap(b, 1);
  side(sub(b, scale(normal, radius)), sub(a, scale(normal, radius)));
  cap(a, -1);
  return points;
}

function capsulePath(a, b, radius) {
  const along = scale(sub(b, a), 1 / distance(a, b)), normal = scale([-along[1], along[0]], radius), r = roundCoordinate(radius);
  const p = (point) => `${roundCoordinate(point[0])} ${roundCoordinate(point[1])}`;
  return `M${p(add(a, normal))}L${p(add(b, normal))}A${r} ${r} 0 0 0 ${p(sub(b, normal))}L${p(sub(a, normal))}A${r} ${r} 0 0 0 ${p(add(a, normal))}Z`;
}

// Loop i lies outside side i of a regular polygon of inradius `opening` around the goal, its band inner edge on that side.
// It runs past the side's clockwise corner to a solid head and past its other corner to a tip hooked through the next
// loop's opening, reaching to `gap` short of that loop's far band. Every loop is the first rotated by 360 / count.
function loopFrames(count, opening, halfWidth, badgeSize) {
  const step = (2 * Math.PI) / count, hollow = halfWidth - LOOP.band, axis = opening + halfWidth;
  const tip = (opening + halfWidth - LOOP.band - LOOP.gap - axis * Math.cos(step)) / Math.sin(step);
  const frames = Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + index * step, normal = [Math.cos(angle), Math.sin(angle)], tangent = [-Math.sin(angle), Math.cos(angle)];
    return { normal, tangent, at: (s) => add(scale(normal, axis), scale(tangent, s)) };
  });
  const [current, previous] = [frames[0], frames[count - 1]];
  let holeEnd = -Infinity;
  for (const point of capsuleOutline(previous.at(tip), previous.at(tip - 4 * axis), halfWidth)) {
    const lateral = dot(point, current.normal) - axis, room = hollow - LOOP.gap;
    if (Math.abs(lateral) < room) holeEnd = Math.max(holeEnd, -dot(point, current.tangent) - Math.sqrt(room * room - lateral * lateral));
  }
  const head = holeEnd + hollow + LOOP.headPad + badgeSize / 2;
  return frames.map((frame) => ({
    ...frame,
    tip: frame.at(tip), holeEnd: frame.at(-holeEnd), head: frame.at(-head),
    outline: capsuleOutline(frame.at(tip), frame.at(-head), halfWidth),
    hollowOutline: capsuleOutline(frame.at(tip), frame.at(-holeEnd), hollow),
    centerline: capsuleOutline(frame.at(tip), frame.at(-holeEnd), halfWidth - LOOP.band / 2),
  }));
}

function inBand(point, loop, halfWidth) {
  return pointSegmentDistance(point, loop.tip, loop.head) < halfWidth - 0.5 && pointSegmentDistance(point, loop.tip, loop.holeEnd) > halfWidth - LOOP.band + 0.5;
}

function crossings(a, b) {
  const found = [];
  for (let i = 0; i < a.centerline.length; i++) {
    const p = a.centerline[i], q = a.centerline[(i + 1) % a.centerline.length];
    for (let j = 0; j < b.centerline.length; j++) {
      const hit = segmentIntersection(p, q, b.centerline[j], b.centerline[(j + 1) % b.centerline.length]);
      if (hit) found.push({ ...hit, reach: LOOP.band / (2 * Math.sin(Math.min(hit.angle, Math.PI / 2) / 2)) + 2 * LOOP.gap });
    }
  }
  return found;
}

// Bands of two loops may share material only inside the reach of their own crossings.
function overlapsOnlyAtCrossings(a, b, halfWidth, points) {
  return [[a, b], [b, a]].every(([owner, probe]) => [...probe.outline, ...probe.hollowOutline].every((point) => !inBand(point, owner, halfWidth) || points.some((hit) => distance(point, hit.point) <= hit.reach)));
}

// The weave holds when each neighbouring pair crosses exactly twice, far enough apart for one over and one under, and
// every other pair of loops stays apart.
function weave(count, opening, halfWidth, badgeSize) {
  const loops = loopFrames(count, opening, halfWidth, badgeSize);
  const pairs = [];
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      const neighbours = j === i + 1 || (i === 0 && j === count - 1);
      const [first, second] = j === i + 1 ? [i, j] : [j, i];
      if (!neighbours && segmentDistance(loops[i].tip, loops[i].head, loops[j].tip, loops[j].head) > 2 * halfWidth) continue;
      const points = neighbours ? crossings(loops[first], loops[second]) : [];
      if (neighbours && (points.length !== 2 || distance(points[0].point, points[1].point) < LOOP.crossingSpread * LOOP.band)) return null;
      if (!overlapsOnlyAtCrossings(loops[first], loops[second], halfWidth, points)) return null;
      if (neighbours) pairs.push({ first, second, points: points.sort((p, q) => Math.hypot(...p.point) - Math.hypot(...q.point)) });
    }
  }
  return { loops, pairs };
}

function solveWeave(count, minOpening, minHalfWidth, badgeSize) {
  let best = null;
  const reachOf = (loops, halfWidth) => Math.max(...loops.map((loop) => Math.hypot(...loop.head))) + halfWidth;
  for (let halfWidth = minHalfWidth; halfWidth <= minHalfWidth + LOOP.widthSearch; halfWidth += LOOP.searchStep) {
    if (best && reachOf(loopFrames(count, minOpening, halfWidth, badgeSize), halfWidth) >= best.reach) break;
    for (let opening = minOpening; opening <= minOpening + LOOP.openingSearch; opening += LOOP.searchStep) {
      const solved = weave(count, opening, halfWidth, badgeSize);
      if (!solved) continue;
      const reach = reachOf(solved.loops, halfWidth);
      if (!best || reach < best.reach) best = { ...solved, opening, halfWidth, reach };
      break;
    }
  }
  if (!best) throw new Error(`No woven layout found for ${count} loops`);
  return best;
}

// The goal's box must sit inside the opening polygon with its pad on every side.
function openingFor(count, block) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [(x * block.width) / 2, (y * block.height) / 2]);
  return Math.max(...Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count, normal = [Math.cos(angle), Math.sin(angle)];
    return Math.max(...corners.map((corner) => dot(corner, normal)));
  })) + CENTER.pad;
}

function placeCaption(block, loop, solved, placed) {
  const { halfWidth, loops } = solved, [hx, hy] = loop.head, offset = halfWidth + CAPTION.gap;
  const sideX = Math.abs(hx) >= 1 ? Math.sign(hx) : 1, sideY = Math.abs(hy) >= 1 ? Math.sign(hy) : 1;
  const candidates = [
    { anchor: sideX > 0 ? "start" : "end", left: sideX > 0 ? hx + offset : hx - offset - block.width, top: hy - block.height / 2 },
    { anchor: "middle", left: hx - block.width / 2, top: sideY > 0 ? hy + offset : hy - offset - block.height },
    { anchor: sideX > 0 ? "start" : "end", left: sideX > 0 ? hx + halfWidth * Math.SQRT1_2 + CAPTION.gap : hx - halfWidth * Math.SQRT1_2 - CAPTION.gap - block.width, top: sideY > 0 ? hy + halfWidth * Math.SQRT1_2 + CAPTION.gap : hy - halfWidth * Math.SQRT1_2 - CAPTION.gap - block.height },
  ];
  for (const candidate of candidates) {
    const box = { left: candidate.left, top: candidate.top, right: candidate.left + block.width, bottom: candidate.top + block.height };
    const clear = loops.every((other) => boxSegmentDistance(box, other.tip, other.head) >= halfWidth + (other === loop ? CAPTION.gap - 0.5 : CAPTION.clearance)) && placed.every((done) => !boxesTouch(box, done.box, CAPTION.clearance));
    if (clear) return { ...candidate, box, x: candidate.anchor === "start" ? box.left : candidate.anchor === "end" ? box.right : (box.left + box.right) / 2 };
  }
  throw new Error("No clear caption position beside a loop head");
}

export function layoutInterwovenLoops({ center, nodes }, measureText, options = {}) {
  const typography = styleText(options), badgeSize = badgeDimensions(options.iconSize).badgeSize;
  const centerLines = wrapLines(center, { style: typography.title, maxWidth: CENTER.maxWidth, wordCap: Infinity, measureText });
  const blocks = nodes.map((node) => wrapTitleBlock(node, { maxWidth: CAPTION.maxWidth, wordCap: Infinity, measureText, style: { title: typography.title, description: TYPE_SCALE.small, gap: CAPTION.descriptionGap } }));
  const minHalfWidth = evenCeil(Math.max(badgeSize / 2 + LOOP.headPad, 2 * LOOP.band + 2 * LOOP.gap));
  const solved = solveWeave(nodes.length, evenCeil(openingFor(nodes.length, centerLines)), minHalfWidth, badgeSize);
  const placed = [];
  solved.loops.forEach((loop, index) => placed.push(placeCaption(blocks[index], loop, solved, placed)));
  const { halfWidth } = solved, xs = [], ys = [];
  for (const loop of solved.loops) for (const point of [loop.tip, loop.head]) { xs.push(point[0] - halfWidth, point[0] + halfWidth); ys.push(point[1] - halfWidth, point[1] + halfWidth); }
  for (const { box } of placed) { xs.push(box.left, box.right); ys.push(box.top, box.bottom); }
  const origin = [BODY.margin - Math.min(...xs), BODY.margin - Math.min(...ys)], at = (point) => add(point, origin), hollow = halfWidth - LOOP.band;
  const loops = solved.loops.map((loop, index) => {
    const head = at(loop.head);
    return {
      path: `${capsulePath(at(loop.tip), head, halfWidth)}${capsulePath(at(loop.tip), at(loop.holeEnd), hollow)}`,
      badge: { x: roundCoordinate(head[0] - badgeSize / 2), y: roundCoordinate(head[1] - badgeSize / 2) },
      caption: { block: blocks[index], x: roundCoordinate(placed[index].x + origin[0]), y: roundCoordinate(placed[index].top + origin[1]), anchor: placed[index].anchor },
      cuts: [],
    };
  });
  for (const { first, second, points } of solved.pairs) {
    const [inner, outer] = points.map((hit) => ({ center: at(hit.point).map(roundCoordinate), reach: roundCoordinate(hit.reach) }));
    loops[second].cuts.push({ over: first, ...inner });
    loops[first].cuts.push({ over: second, ...outer });
  }
  const width = evenCeil(Math.max(...xs) - Math.min(...xs) + 2 * BODY.margin), height = evenCeil(Math.max(...ys) - Math.min(...ys) + 2 * BODY.margin);
  return { loops, center: { lines: centerLines, x: roundCoordinate(origin[0]), y: roundCoordinate(origin[1] - centerLines.height / 2) }, gap: LOOP.gap, width, height, options };
}

export function InterwovenLoopsBody({ layout: l, icons }) {
  const theme = useTheme(), o = l.options, treatment = styleGeometry(o);
  const colors = itemColors(l.loops.length, { colors: "palette", palette: o.palette || theme.colors.palette });
  const fills = colors.map((color) => mixHex(color, theme.colors.surface, BODY.fillMix));
  const maskId = (index) => scopedId("woven-loop-under", [l.width, l.height, index, ...l.loops[index].cuts.flatMap((cut) => cut.center)]);
  const clipId = (index, cut) => scopedId("woven-loop-crossing", [index, cut.over, ...cut.center, cut.reach]);
  return (
    <g>
      <defs>
        {l.loops.map((loop, index) => loop.cuts.map((cut) => <clipPath key={`${index}-${cut.over}`} id={clipId(index, cut)}><circle cx={cut.center[0]} cy={cut.center[1]} r={cut.reach} /></clipPath>))}
        {l.loops.map((loop, index) => (
          <mask key={index} id={maskId(index)} maskUnits="userSpaceOnUse" x={0} y={0} width={l.width} height={l.height}>
            <rect width={l.width} height={l.height} fill="white" />
            {loop.cuts.map((cut) => <path key={cut.over} d={l.loops[cut.over].path} fillRule="evenodd" fill="black" stroke="black" strokeWidth={2 * l.gap} clipPath={`url(#${clipId(index, cut)})`} />)}
          </mask>
        ))}
      </defs>
      {l.loops.map((loop, index) => <path key={index} d={loop.path} fillRule="evenodd" fill={fills[index]} mask={`url(#${maskId(index)})`} />)}
      {l.loops.map((loop, index) => <Badge key={index} icon={icons[index]} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} variant={o.iconPaint} color={colors[index]} x={loop.badge.x} y={loop.badge.y} />)}
      <TextLines textLines={l.center.lines} x={l.center.x} y={l.center.y} anchor="middle" textColor={theme.colors.strong} />
      {l.loops.map((loop, index) => <TitleBlock key={index} titleBlock={loop.caption.block} x={loop.caption.x} y={loop.caption.y} anchor={loop.caption.anchor} />)}
    </g>
  );
}
