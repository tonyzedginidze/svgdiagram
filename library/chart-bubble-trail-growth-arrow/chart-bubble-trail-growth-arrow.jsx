import React from "react";
import {
  englishLabels,
  Badge, Connector, LINE_WIDTHS, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, arcPath, badgeDimensions, boxesOverlap,
  evenCeil, measureBadgeLabel, measureLines, mixHex, rampColors, roundCoordinate, roundedPolygonPath, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The trail's centerline: a cubic curve in unit space that leaves the lower left almost level and bends up into a steep
// climb at the upper right; samples is how finely it is cut into the polyline the discs are packed along.
const CURVE = Object.freeze({ controls: [[0, 0], [0.42, -0.07], [0.8, -0.16], [0.97, -0.8]], samples: 900 });
// The discs: the arc length the whole trail aims for, the clear gap between neighbouring discs, the largest disc's radius
// bounds, and the smallest radius still drawn as a visible disc.
const TRAIL = Object.freeze({ length: 1060, gap: 3, maxRadius: 54, visibleRadius: 3 });
// The isosceles arrowhead past the last disc, in last-disc radii: centred on the trail's end direction (from the
// second-last disc's center to the last's), its flat base square to that direction the trail gap beyond the disc, so it
// is tangent to the disc's gap circle; half its base width is halfWidth and its tip lies length beyond the base. radius
// rounds its corners.
const HEAD = Object.freeze({ halfWidth: 1.1, length: 1.4, radius: 3 });
// A milestone's ring: gap px outside its disc, broken clearance px short of any neighbouring disc.
const RING = Object.freeze({ gap: 4, clearance: 2.5 });
// A milestone's callout: the number badge sits on the ring, a leader of leader px (lengthened by step px up to tries
// times until clear) runs to a text block at most width px wide, kept clearance px from every disc and block.
const CALLOUT = Object.freeze({ badge: "xs", leader: 16, step: 6, tries: 60, width: 176, wordCap: 220, clearance: 8, rowGap: 6, lineGap: 3, align: 0.38 });
// The first and last periods' value labels sit gap px outside their discs, on the trail's outer side.
const END = Object.freeze({ gap: 8, width: 140, wordCap: 200 });
// The key under the trail's outer bend: at most width px wide.
const KEY = Object.freeze({ width: 250, lineGap: 4, step: 6 });
const PADDING = 20;
const NOTE = "Disc area is proportional to the value. One disc per period in order; the curve's shape is schematic.";

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const scale = (a, k) => [a[0] * k, a[1] * k];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const roundPoint = (point) => point.map(roundCoordinate);
const clockAngle = ([dx, dy]) => (Math.atan2(dx, -dy) * 180) / Math.PI;

export function trailRadii(values) {
  const largest = Math.max(...values);
  const shares = values.map((value) => Math.sqrt(value / largest));
  const radius = Math.min(TRAIL.maxRadius, (TRAIL.length - (values.length - 1) * TRAIL.gap) / (2 * shares.reduce((sum, share) => sum + share, 0)));
  return shares.map((share) => radius * share);
}

export const minimumTrailRadius = TRAIL.visibleRadius;

function bezierPolyline() {
  const [p0, p1, p2, p3] = CURVE.controls;
  return Array.from({ length: CURVE.samples + 1 }, (_, index) => {
    const t = index / CURVE.samples, u = 1 - t;
    const weights = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [p0, p1, p2, p3].reduce((point, control, k) => add(point, scale(control, weights[k])), [0, 0]);
  });
}

// The first point past `from` along the polyline at exactly `reach` from `center`: where the polyline leaves the circle.
function exitAlong(polyline, from, center, reach) {
  for (let segment = from.segment; segment < polyline.length - 1; segment += 1) {
    const a = polyline[segment], b = polyline[segment + 1];
    const d = [b[0] - a[0], b[1] - a[1]], f = [a[0] - center[0], a[1] - center[1]];
    const qa = d[0] * d[0] + d[1] * d[1], qb = 2 * (f[0] * d[0] + f[1] * d[1]), qc = f[0] * f[0] + f[1] * f[1] - reach * reach;
    const discriminant = qb * qb - 4 * qa * qc;
    if (discriminant < 0) continue;
    const t = (-qb + Math.sqrt(discriminant)) / (2 * qa);
    if (t >= (segment === from.segment ? from.t : 0) && t <= 1) {
      const length = Math.sqrt(qa);
      return { segment, t, point: add(a, scale(d, t)), tangent: [d[0] / length, d[1] / length] };
    }
  }
  return null;
}

// Each disc's center on the curve scaled by size: the first at the curve's start, every next one exactly its two radii
// and the gap from the one before (a true tangent chord, not an arc length), then room for the arrowhead.
function packTrail(polyline, radii, size, headReach) {
  const first = polyline[0], second = polyline[1], length = distance(first, second);
  let position = { segment: 0, t: 0, point: first, tangent: [(second[0] - first[0]) / length, (second[1] - first[1]) / length] };
  const stops = [position];
  for (let index = 1; index <= radii.length; index += 1) {
    const reach = index < radii.length ? radii[index - 1] + radii[index] + TRAIL.gap : headReach;
    position = exitAlong(polyline, position, position.point, reach / size);
    if (!position) return null;
    stops.push(position);
  }
  return stops;
}

function fitTrail(radii) {
  const polyline = bezierPolyline(), last = radii[radii.length - 1];
  const headReach = last + TRAIL.gap + HEAD.length * last;
  let low = 0, high = 256;
  while (!packTrail(polyline, radii, high, headReach)) high *= 2;
  for (let step = 0; step < 48; step += 1) {
    const middle = (low + high) / 2;
    if (packTrail(polyline, radii, middle, headReach)) high = middle;
    else low = middle;
  }
  const stops = packTrail(polyline, radii, high, headReach);
  return stops.slice(0, radii.length).map((stop, index) => ({
    index,
    radius: radii[index],
    center: scale(stop.point, high),
    tangent: stop.tangent,
    // The side the trail bends toward (its inside), a left turn on screen.
    inner: [stop.tangent[1], -stop.tangent[0]],
  }));
}

function requireClearTrail(discs) {
  discs.forEach((disc, i) => discs.slice(i + 1).forEach((other) => {
    if (distance(disc.center, other.center) < disc.radius + other.radius + TRAIL.gap - 0.01) throw new Error(`Discs ${disc.index + 1} and ${other.index + 1} overlap on the trail`);
  }));
}

function headAxis(discs) {
  const [before, last] = discs.slice(-2), along = [last.center[0] - before.center[0], last.center[1] - before.center[1]];
  const length = Math.hypot(along[0], along[1]);
  return [along[0] / length, along[1] / length];
}

function headPoints(disc, axis) {
  const { center, radius } = disc, side = [axis[1], -axis[0]];
  const at = (forward, across) => add(center, add(scale(axis, forward), scale(side, across)));
  const base = radius + TRAIL.gap;
  const [tip, left, right] = [at(base + HEAD.length * radius, 0), at(base, HEAD.halfWidth * radius), at(base, -HEAD.halfWidth * radius)];
  if (Math.abs(distance(tip, left) - distance(tip, right)) > 1e-6) throw new Error("The arrowhead's sides must be equal");
  return [tip, left, right].map(roundPoint);
}

const boxOf = (points) => ({
  left: Math.min(...points.map((p) => p[0])), top: Math.min(...points.map((p) => p[1])),
  right: Math.max(...points.map((p) => p[0])), bottom: Math.max(...points.map((p) => p[1])),
});
const grow = (box, by) => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });

function circleMeetsBox([cx, cy], radius, box) {
  const dx = Math.max(box.left - cx, 0, cx - box.right), dy = Math.max(box.top - cy, 0, cy - box.bottom);
  return dx * dx + dy * dy < radius * radius;
}

// A text block of rows, each row one or more measured pieces side by side, aligned within the block's width.
function measureBlock(rows, gap) {
  const widths = rows.map((row) => row.reduce((sum, piece, k) => sum + piece.width + (k ? CALLOUT.rowGap : 0), 0));
  const heights = rows.map((row) => Math.max(...row.map((piece) => piece.height)));
  return { rows, widths, heights, gap, width: Math.max(...widths), height: heights.reduce((sum, h) => sum + h, 0) + gap * (rows.length - 1) };
}

function alignmentFor(direction) {
  return direction[0] < -CALLOUT.align ? "end" : direction[0] > CALLOUT.align ? "start" : "middle";
}

// The block's box when the ray from `anchor` along `direction` enters it through its nearest edge at `anchor`.
function blockBox(block, anchor, direction) {
  const reach = Math.min(block.width / (2 * Math.abs(direction[0]) || 1e-9), block.height / (2 * Math.abs(direction[1]) || 1e-9));
  const [cx, cy] = add(anchor, scale(direction, reach));
  return { left: cx - block.width / 2, top: cy - block.height / 2, right: cx + block.width / 2, bottom: cy + block.height / 2 };
}

function placedBlock(block, box, alignment) {
  let top = box.top;
  const pieces = block.rows.flatMap((row, r) => {
    const rowTop = top;
    top += block.heights[r] + block.gap;
    let x = alignment === "start" ? box.left : alignment === "end" ? box.right - block.widths[r] : (box.left + box.right) / 2 - block.widths[r] / 2;
    return row.map((piece) => {
      const placed = { textLines: piece, role: piece.role, x: roundCoordinate(x), y: roundCoordinate(rowTop + (block.heights[r] - piece.height) / 2) };
      x += piece.width + CALLOUT.rowGap;
      return placed;
    });
  });
  return { box: Object.fromEntries(Object.entries(box).map(([key, value]) => [key, roundCoordinate(value)])), pieces };
}

function withRole(block, role) {
  return { ...block, role };
}

function ringArcs(disc, discs, headAxis) {
  const ring = disc.radius + RING.gap;
  const blocked = discs.filter((other) => other !== disc).flatMap((other) => {
    const d = distance(disc.center, other.center), reach = other.radius + RING.clearance;
    if (d - ring >= reach) return [];
    const cosine = (ring * ring + d * d - reach * reach) / (2 * ring * d);
    const half = (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
    const middle = clockAngle([other.center[0] - disc.center[0], other.center[1] - disc.center[1]]);
    return [[middle - half, middle + half]];
  });
  if (headAxis) {
    const middle = clockAngle(headAxis);
    blocked.push([middle - 90, middle + 90]);
  }
  const pieces = blocked.flatMap(([start, end]) => {
    const s = ((start % 360) + 360) % 360, e = s + (end - start);
    return e > 360 ? [[s, 360], [0, e - 360]] : [[s, e]];
  }).sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const piece of pieces) {
    const last = merged[merged.length - 1];
    if (last && piece[0] <= last[1]) last[1] = Math.max(last[1], piece[1]);
    else merged.push([...piece]);
  }
  if (!merged.length) return [{ start: 0, end: 360 }];
  const open = merged.map((piece, k) => ({ start: piece[1], end: k + 1 < merged.length ? merged[k + 1][0] : merged[0][0] + 360 }));
  return open.filter((arc) => arc.end - arc.start > 2).map((arc) => ({ start: roundCoordinate(arc.start), end: roundCoordinate(arc.end) }));
}

export function layoutBubbleTrail({ categories, values, valueLabel, milestones, prefix, suffix }, measureText, localize = englishLabels) {
  const radii = trailRadii(values);
  const discs = fitTrail(radii);
  requireClearTrail(discs);
  const last = discs[discs.length - 1];
  const axis = headAxis(discs);
  const head = headPoints(last, axis);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const obstacles = [...discs.map((disc) => ({ center: disc.center, radius: disc.radius })), { box: boxOf(head) }];
  const clear = (box, ignore) => obstacles.every((obstacle) => obstacle === ignore || (obstacle.box
    ? !boxesOverlap(grow(box, CALLOUT.clearance), obstacle.box)
    : !circleMeetsBox(obstacle.center, obstacle.radius + CALLOUT.clearance, box)));
  const small = (text, style) => withRole(measureLines([text], { style, measureText }), style === TYPE_SCALE.small ? "muted" : "strong");
  const wrapped = (text, style, role, width, wordCap) => withRole(wrapLines(text, { style, maxWidth: width, wordCap, measureText }), role);

  const badge = badgeDimensions(CALLOUT.badge).badgeSize / 2;
  const callouts = milestones.map((milestone, number) => {
    const disc = discs[categories.indexOf(milestone.position)];
    const direction = disc.inner, alignment = alignmentFor(direction);
    const rows = [
      [wrapped(milestone.label, TYPE_SCALE.bodyStrong, "strong", CALLOUT.width, CALLOUT.wordCap)],
      [small(format(values[disc.index]), TYPE_SCALE.smallStrong), small(milestone.position, TYPE_SCALE.small)],
      ...(milestone.description === undefined ? [] : [[wrapped(milestone.description, TYPE_SCALE.small, "muted", CALLOUT.width, CALLOUT.wordCap)]]),
    ];
    const block = measureBlock(rows, CALLOUT.lineGap);
    const badgeCenter = add(disc.center, scale(direction, disc.radius + RING.gap + badge));
    const badgeBox = { left: badgeCenter[0] - badge, top: badgeCenter[1] - badge, right: badgeCenter[0] + badge, bottom: badgeCenter[1] + badge };
    if (discs.some((other) => other !== disc && circleMeetsBox(other.center, other.radius + TRAIL.gap, badgeBox))) throw new Error(`Milestone ${number + 1}'s badge overlaps a neighbouring disc`);
    for (let attempt = 0; attempt < CALLOUT.tries; attempt += 1) {
      const anchor = add(badgeCenter, scale(direction, badge + CALLOUT.leader + attempt * CALLOUT.step));
      const box = blockBox(block, anchor, direction);
      if (!clear(box)) continue;
      const callout = {
        disc: disc.index, number: measureBadgeLabel(String(number + 1), { size: CALLOUT.badge, measureText }),
        badge: roundPoint([badgeCenter[0] - badge, badgeCenter[1] - badge]),
        leader: [roundPoint(add(badgeCenter, scale(direction, badge))), roundPoint(anchor)],
        arcs: ringArcs(disc, discs, disc === last ? axis : undefined), ...placedBlock(block, box, alignment),
      };
      obstacles.push({ box: grow(callout.box, 0) }, { box: badgeBox });
      return callout;
    }
    throw new TextFitError(`Milestone ${number + 1}'s callout finds no clear place beside its disc; shorten its label or description`);
  });

  const marked = new Set(callouts.map((callout) => callout.disc));
  const ends = [discs[0], last].filter((disc) => !marked.has(disc.index)).map((disc) => {
    const direction = scale(disc.inner, -1), alignment = alignmentFor(direction);
    const block = measureBlock([
      [wrapped(format(values[disc.index]), TYPE_SCALE.title, "strong", END.width, END.wordCap)],
      [wrapped(categories[disc.index], TYPE_SCALE.small, "muted", END.width, END.wordCap)],
    ], CALLOUT.lineGap);
    for (let attempt = 0; attempt < CALLOUT.tries; attempt += 1) {
      const anchor = add(disc.center, scale(direction, disc.radius + END.gap + attempt * CALLOUT.step));
      const box = blockBox(block, anchor, direction);
      if (!clear(box)) continue;
      const end = placedBlock(block, box, alignment);
      obstacles.push({ box: end.box });
      return end;
    }
    throw new TextFitError(`The value label of ${categories[disc.index]} finds no clear place beside its disc`);
  });

  const extent = boxOf([
    ...discs.flatMap((disc) => [add(disc.center, [-disc.radius, -disc.radius]), add(disc.center, [disc.radius, disc.radius])]),
    ...head,
    ...[...callouts, ...ends].flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]),
  ]);
  const keyBlock = measureBlock([
    [wrapped(valueLabel, TYPE_SCALE.bodyStrong, "strong", KEY.width, KEY.width)],
    [wrapped(localize(NOTE), TYPE_SCALE.small, "muted", KEY.width, KEY.width)],
  ], KEY.lineGap);
  let keyTop = extent.bottom - keyBlock.height;
  const keyBox = () => ({ left: extent.right - keyBlock.width, top: keyTop, right: extent.right, bottom: keyTop + keyBlock.height });
  while (!clear(keyBox())) keyTop += KEY.step;
  const key = placedBlock(keyBlock, keyBox(), "start");

  const all = boxOf([[extent.left, extent.top], [extent.right, extent.bottom], [key.box.left, key.box.top], [key.box.right, key.box.bottom]]);
  const origin = [roundCoordinate(PADDING - all.left), roundCoordinate(PADDING - all.top)];
  return {
    width: evenCeil(all.right - all.left + 2 * PADDING),
    height: evenCeil(all.bottom - all.top + 2 * PADDING),
    origin,
    discs: discs.map((disc) => ({ index: disc.index, center: roundPoint(disc.center), radius: roundCoordinate(disc.radius) })),
    head,
    callouts,
    ends,
    key,
  };
}

// A disc's tones in its ramp color under one light from the upper left: a lifted highlight, the base, and a rim turned
// slightly away from the light.
function discTones(color, theme) {
  const { colors } = theme, dark = theme.mode === "dark";
  const [light, shade] = dark ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  return { highlight: mixHex(color, light, dark ? 0.18 : 0.42), base: color, rim: mixHex(color, shade, dark ? 0.3 : 0.16) };
}

function Disc({ disc, color }) {
  const theme = useTheme(), tones = discTones(color, theme);
  const fillId = scopedId("bubble-trail-disc", [tones.highlight, tones.base, tones.rim]);
  const [cx, cy] = disc.center;
  return <g className="bubble-trail-disc">
    <defs>
      <radialGradient id={fillId} cx={0.4} cy={0.36} r={0.7} fx={0.34} fy={0.3}>
        <stop offset={0} stopColor={tones.highlight} />
        <stop offset={0.55} stopColor={tones.base} />
        <stop offset={1} stopColor={tones.rim} />
      </radialGradient>
    </defs>
    <circle cx={cx} cy={cy} r={disc.radius} fill={`url(#${fillId})`} />
    <circle cx={cx} cy={cy} r={roundCoordinate(Math.max(0.5, disc.radius - 0.4))} fill="none" stroke={tones.rim} strokeOpacity={0.5} strokeWidth={LINE_WIDTHS.hairline} />
  </g>;
}

function Block({ block, colors }) {
  const ink = { strong: colors.strong, muted: colors.muted };
  return block.pieces.map((piece, k) => <TextLines key={k} textLines={piece.textLines} x={piece.x} y={piece.y} textColor={ink[piece.textLines.role]} />);
}

export function BubbleTrailBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const ramp = rampColors(accent, layout.discs.length, { faintest: theme.mode === "dark" ? 0.55 : 0.68, theme });
  const ringColor = accentShade(accent, theme);
  const lastColor = ramp[ramp.length - 1], lastTones = discTones(lastColor, theme);
  return <g className="chart-bubble-trail-growth-arrow">
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.callouts.map((callout) => {
        const disc = layout.discs[callout.disc];
        return <g key={`ring-${callout.disc}`}>
          {callout.arcs.map((arc, k) => (
            <path key={k} d={arcPath({ cx: disc.center[0], cy: disc.center[1], radius: roundCoordinate(disc.radius + RING.gap), start: arc.start, end: arc.end })} fill="none" stroke={ringColor} strokeWidth={LINE_WIDTHS.regular} strokeLinecap="round" />
          ))}
        </g>;
      })}
      {layout.discs.map((disc) => <Disc key={disc.index} disc={disc} color={ramp[disc.index]} />)}
      <path d={roundedPolygonPath(layout.head, HEAD.radius)} fill={lastTones.base} stroke={lastTones.rim} strokeOpacity={0.5} strokeWidth={LINE_WIDTHS.hairline} />
      {layout.callouts.map((callout) => <g key={`callout-${callout.disc}`}>
        <Connector x1={callout.leader[0][0]} y1={callout.leader[0][1]} x2={callout.leader[1][0]} y2={callout.leader[1][1]} />
        <Badge label={callout.number} size={CALLOUT.badge} x={callout.badge[0]} y={callout.badge[1]} radius="full" color={accent} variant="solid" />
        <Block block={callout} colors={colors} />
      </g>)}
      {layout.ends.map((end, k) => <Block key={`end-${k}`} block={end} colors={colors} />)}
      <Block block={layout.key} colors={colors} />
    </g>
  </g>;
}
