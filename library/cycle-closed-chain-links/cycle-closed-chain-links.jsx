import React from "react";
import {
  BADGE_SIZES, Badge, Callout, evenCeil, itemColors, measureBadgeLabel, measureCallout, mixHex, roundCoordinate, scopedId, spreadLabels, styleText, useTheme,
} from "svgdiagram-ai/kit";

// The chain links: band is each link's wire width, gap the ground-colored clearance where one wire passes over another,
// numberSize and numberPad the stage number badge in each opening and its room from every wire, minAngle the shallowest
// crossing that still reads as one wire over another, and clearance the ground kept between links that do not touch.
const LINK = Object.freeze({ band: 20, gap: 3, numberSize: "md", numberPad: 8, minAngle: 45, clearance: 8 });
// The link search: half-axis lengths tried in steps up to lengthSearch, and the overlaps tried at each junction, as
// signed multiples of the wire's centerline radius between the two end-cap centers (-1 puts each wire through the other
// link's cap center, the classic chain interlock).
const SEARCH = Object.freeze({ lengthStep: 2, lengthSearch: 200, overlaps: [-1, -0.9, -1.1, -0.8, -1.2, -0.7, -1.3] });
// Probe density: points per semicircle and per straight side when sampling link outlines for crossings.
const PROBE = Object.freeze({ arcSteps: 72, edgeSteps: 24 });
// Round-wire shading as shares of the band from its inner edge: a darker inner run and a lighter strip past the middle.
const WIRE = Object.freeze({ shade: 0.3, shadeMix: 0.12, highlightFrom: 0.58, highlightTo: 0.72, highlightMix: 0.18, fillMix: 0.12 });
// Stage captions in two columns: wrap width, long-word allowance, distance from the ring, vertical gap between captions,
// room between a leader's end and its link, and the step a leader moves outward to clear other links.
const CAPTION = Object.freeze({ maxWidth: 184, wordCap: 236, columnGap: 36, gap: 14, anchorGap: 4, step: 2, search: 160 });
// Body edge allowance.
const BODY = Object.freeze({ margin: 2 });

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

// A stadium outline around the axis from a to b at the given radius, sampled for probing.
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

const bandPath = (link, from, to) => `${capsulePath(link.ends[0], link.ends[1], to)}${capsulePath(link.ends[0], link.ends[1], from)}`;

// Link i lies across the radius at angle start + i * step, its axis of half-length `length` at distance `axis` from the
// ring's center, so each link's leading end meets the next link's trailing end at the junction between them.
function linkFrames(count, start, axis, length, outer) {
  const step = (2 * Math.PI) / count, wire = outer - LINK.band / 2;
  return Array.from({ length: count }, (_, index) => {
    const angle = start + index * step, radial = [Math.cos(angle), Math.sin(angle)], tangent = [-radial[1], radial[0]], middle = scale(radial, axis);
    const ends = [sub(middle, scale(tangent, length)), add(middle, scale(tangent, length))];
    return { radial, middle, ends, outline: capsuleOutline(...ends, outer), hollowOutline: capsuleOutline(...ends, outer - LINK.band), centerline: capsuleOutline(...ends, wire) };
  });
}

function inBand(point, link, outer) {
  const reach = pointSegmentDistance(point, ...link.ends);
  return reach < outer - 0.5 && reach > outer - LINK.band + 0.5;
}

function crossings(a, b) {
  const found = [];
  for (let i = 0; i < a.centerline.length; i++) {
    const p = a.centerline[i], q = a.centerline[(i + 1) % a.centerline.length];
    for (let j = 0; j < b.centerline.length; j++) {
      const hit = segmentIntersection(p, q, b.centerline[j], b.centerline[(j + 1) % b.centerline.length]);
      if (hit) found.push({ ...hit, reach: LINK.band / (2 * Math.sin(Math.min(hit.angle, Math.PI / 2) / 2)) + 2 * LINK.gap });
    }
  }
  return found;
}

// Two links may share wire only inside the reach of their own crossings.
function overlapsOnlyAtCrossings(a, b, outer, points) {
  return [[a, b], [b, a]].every(([owner, probe]) => [...probe.outline, ...probe.hollowOutline].every((point) => !inBand(point, owner, outer) || points.some((hit) => distance(point, hit.point) <= hit.reach)));
}

// Every junction is the first one rotated, so the chain holds when the first pair of links crosses exactly twice at
// readable angles, far enough apart for one over and one under, keeps clear of the next link's number, and every pair
// of links that are not neighbours stays apart.
function junction(links, outer, numberRoom) {
  const [first, second] = links, last = links.at(-1);
  if (pointSegmentDistance(first.middle, ...second.ends) - outer < numberRoom || pointSegmentDistance(first.middle, ...last.ends) - outer < numberRoom) return null;
  for (let index = 2; index < links.length - 1; index++) if (segmentDistance(...first.ends, ...links[index].ends) - 2 * outer < LINK.clearance) return null;
  const points = crossings(first, second);
  if (points.length !== 2 || points.some((hit) => hit.angle < (LINK.minAngle * Math.PI) / 180)) return null;
  if (distance(points[0].point, points[1].point) < points[0].reach + points[1].reach) return null;
  return overlapsOnlyAtCrossings(first, second, outer, points) ? points : null;
}

function solveChain(count, start, outer, numberRoom) {
  const half = Math.PI / count, wire = outer - LINK.band / 2;
  let best = null;
  for (let length = SEARCH.lengthStep; length <= SEARCH.lengthSearch; length += SEARCH.lengthStep) {
    if (best && length + outer >= best.reach) break;
    for (const overlap of SEARCH.overlaps) {
      const axis = (length * Math.cos(half) - (overlap * wire) / 2) / Math.sin(half);
      const links = linkFrames(count, start, axis, length, outer);
      if (!junction(links, outer, numberRoom)) continue;
      const reach = Math.hypot(axis, length) + outer;
      if (!best || reach < best.reach) best = { links, axis, length, reach };
      break;
    }
  }
  if (!best) throw new Error(`No interlocked chain found for ${count} links`);
  return best;
}

// A leader from a caption at (x, y) to its link is blocked when it passes closer than the clearance to another link.
function leaderBlocked(from, to, links, owner, outer) {
  return links.some((link, index) => segmentDistance(from, to, ...link.ends) < outer + (index === owner ? CAPTION.anchorGap - 0.5 : LINK.clearance));
}

export function layoutChainCycle({ stages }, measureText, options = {}) {
  const count = stages.length, start = -Math.PI / 2 + (count % 2 ? Math.PI / (2 * count) : Math.PI / count);
  const numberSize = BADGE_SIZES[LINK.numberSize].badgeSize, numberRoom = numberSize / 2 + LINK.numberPad;
  const outer = evenCeil(LINK.band + numberRoom);
  const { links } = solveChain(count, start, outer, numberRoom);
  const extent = (axis, sign) => sign * Math.max(...links.flatMap((link) => link.ends.map((end) => sign * end[axis]))) + sign * outer;
  const ring = { left: extent(0, -1), right: extent(0, 1), top: extent(1, -1), bottom: extent(1, 1) };
  const callouts = stages.map((stage) => measureCallout(stage, { maxWidth: CAPTION.maxWidth, wordCap: CAPTION.wordCap, measureText, style: styleText(options) }));
  const captions = links.map((link, index) => {
    const right = link.radial[0] > 0, x = right ? ring.right + CAPTION.columnGap : ring.left - CAPTION.columnGap;
    const anchor = add(link.middle, scale(link.radial, outer + CAPTION.anchorGap)), away = link.radial[1] >= 0 ? 1 : -1;
    let lineY = anchor[1];
    while (leaderBlocked([x, lineY], anchor, links, index, outer)) {
      lineY += away * CAPTION.step;
      if (Math.abs(lineY - anchor[1]) > CAPTION.search) throw new Error(`No clear leader for stage ${index + 1}`);
    }
    return { right, x, anchor, lineY, callout: callouts[index] };
  });
  for (const right of [false, true]) {
    const column = captions.filter((caption) => caption.right === right);
    const tops = spreadLabels(column.map((caption) => ({ center: caption.lineY - caption.callout.lineY + caption.callout.height / 2, height: caption.callout.height })), { top: -Infinity, gap: CAPTION.gap });
    column.forEach((caption, index) => { caption.y = tops[index]; });
  }
  captions.forEach((caption, index) => {
    if (leaderBlocked([caption.x, caption.y + caption.callout.lineY], caption.anchor, links, index, outer)) throw new Error(`Stage ${index + 1}'s leader crosses another link once captions are spread`);
  });
  const xs = [ring.left, ring.right, ...captions.map((caption) => caption.right ? caption.x + caption.callout.width : caption.x - caption.callout.width)];
  const ys = [ring.top, ring.bottom, ...captions.flatMap((caption) => [caption.y, caption.y + caption.callout.height])];
  const origin = [BODY.margin - Math.min(...xs), BODY.margin - Math.min(...ys)], at = (point) => add(point, origin).map(roundCoordinate);
  const placed = links.map((link, index) => {
    const ends = link.ends.map(at), caption = captions[index], middle = at(link.middle);
    return {
      ends, middle,
      number: { label: measureBadgeLabel(String(index + 1), { size: LINK.numberSize, measureText }), x: roundCoordinate(middle[0] - numberSize / 2), y: roundCoordinate(middle[1] - numberSize / 2) },
      caption: { callout: caption.callout, side: caption.right ? "right" : "left", x: roundCoordinate(caption.x + origin[0]), y: roundCoordinate(caption.y + origin[1]), anchor: at(caption.anchor) },
      cuts: [],
    };
  });
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count;
    const [inner, outerHit] = crossings(links[index], links[next]).sort((p, q) => Math.hypot(...p.point) - Math.hypot(...q.point)).map((hit) => ({ center: at(hit.point), reach: roundCoordinate(hit.reach) }));
    placed[next].cuts.push({ over: index, ...inner });
    placed[index].cuts.push({ over: next, ...outerHit });
  }
  const width = evenCeil(Math.max(...xs) - Math.min(...xs) + 2 * BODY.margin), height = evenCeil(Math.max(...ys) - Math.min(...ys) + 2 * BODY.margin);
  return { links: placed, outer, width, height, options };
}

export function ChainCycleBody({ layout: l }) {
  const theme = useTheme(), o = l.options, inner = l.outer - LINK.band, lit = theme.mode !== "dark";
  const colors = itemColors(l.links.length, { colors: o.colors, accent: o.accent ?? theme.colors.accent, palette: o.palette || theme.colors.palette });
  const wire = (link) => bandPath(link, inner, l.outer);
  const maskId = (index) => scopedId("chain-link-under", [l.width, l.height, index, ...l.links[index].cuts.flatMap((cut) => cut.center)]);
  const clipId = (index, cut) => scopedId("chain-link-crossing", [index, cut.over, ...cut.center, cut.reach]);
  return (
    <g>
      <defs>
        {l.links.map((link, index) => link.cuts.map((cut) => <clipPath key={`${index}-${cut.over}`} id={clipId(index, cut)}><circle cx={cut.center[0]} cy={cut.center[1]} r={cut.reach} /></clipPath>))}
        {l.links.map((link, index) => (
          <mask key={index} id={maskId(index)} maskUnits="userSpaceOnUse" x={0} y={0} width={l.width} height={l.height}>
            <rect width={l.width} height={l.height} fill="white" />
            {link.cuts.map((cut) => <path key={cut.over} d={wire(l.links[cut.over])} fillRule="evenodd" fill="black" stroke="black" strokeWidth={2 * LINK.gap} clipPath={`url(#${clipId(index, cut)})`} />)}
          </mask>
        ))}
      </defs>
      {l.links.map((link, index) => {
        const fill = mixHex(colors[index], theme.colors.surface, WIRE.fillMix);
        return (
          <g key={index} mask={`url(#${maskId(index)})`}>
            <path d={wire(link)} fillRule="evenodd" fill={fill} />
            {lit && <path d={bandPath(link, inner, inner + WIRE.shade * LINK.band)} fillRule="evenodd" fill={mixHex(fill, theme.colors.strong, WIRE.shadeMix)} />}
            {lit && <path d={bandPath(link, inner + WIRE.highlightFrom * LINK.band, inner + WIRE.highlightTo * LINK.band)} fillRule="evenodd" fill={mixHex(fill, theme.colors.surface, WIRE.highlightMix)} />}
          </g>
        );
      })}
      {l.links.map((link, index) => <Badge key={index} label={link.number.label} size={LINK.numberSize} x={link.number.x} y={link.number.y} radius="full" shell={false} color={colors[index]} variant="solid" />)}
      {l.links.map((link, index) => <Callout key={index} callout={link.caption.callout} side={link.caption.side} x={link.caption.x} y={link.caption.y} anchorX={link.caption.anchor[0]} anchorY={link.caption.anchor[1]} />)}
    </g>
  );
}
